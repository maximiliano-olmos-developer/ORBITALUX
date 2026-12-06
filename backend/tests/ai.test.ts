import { describe, expect, it, vi } from 'vitest';
import { ask, type AskDeps } from '../src/ai/ask.js';
import { makeAnthropicProvider } from '../src/ai/provider.js';
import { buildSystemPrompt, buildUserMessage, parseModelOutput } from '../src/ai/prompt.js';
import { toSources } from '../src/ai/sources.js';
import type { Source } from '../src/ai/types.js';

const src = (n: number): Source => ({ n, id: `ntrs:${n}`, title: `Paper ${n}`, url: `https://ntrs.nasa.gov/citations/${n}`, published: '2020-01-01', center: 'Ames Research Center', abstract: `Abstract ${n}` });
const sources = [src(1), src(2)];

describe('parseModelOutput', () => {
  it('keeps valid claims and builds references only from retrieved sources', () => {
    const out = parseModelOutput(JSON.stringify({ answer: 'A', insufficient: false, claims: [
      { text: 'c1', type: 'confirmed', sources: [1, 1] }, { text: 'c2', type: 'estimate', sources: [2] }] }), sources);
    expect(out.structured).toBe(true);
    expect(out.claims[0]).toEqual({ text: 'c1', type: 'confirmed', sources: [1] });
    expect(out.references.map((r) => r.n)).toEqual([1, 2]);
  });
  it('drops invented source numbers and downgrades uncited "confirmed" claims', () => {
    const out = parseModelOutput('{"answer":"A","claims":[{"text":"x","type":"confirmed","sources":[9, "1", 1.5]},{"text":"y","type":"weird","sources":[1]}]}', sources);
    expect(out.claims[0]).toMatchObject({ type: 'unsupported', sources: [] });
    expect(out.claims[1]).toMatchObject({ type: 'unsupported', sources: [1] });
    expect(out.references.map((r) => r.n)).toEqual([1]);
  });
  it('accepts fenced JSON and falls back to plain text when not JSON', () => {
    expect(parseModelOutput('```json\n{"answer":"A","claims":[]}\n```', sources).structured).toBe(true);
    const plain = parseModelOutput('just text', sources);
    expect(plain).toMatchObject({ answer: 'just text', structured: false, references: [] });
  });
  it('carries the insufficient flag', () => {
    expect(parseModelOutput('{"answer":"no","insufficient":true,"claims":[]}', sources).insufficient).toBe(true);
  });
});

describe('prompts', () => {
  it('numbers sources and states the grounding rules', () => {
    const m = buildUserMessage('q?', sources);
    expect(m).toContain('[1] Paper 1'); expect(m).toContain('[2] Paper 2'); expect(m.endsWith('q?')).toBe(true);
    expect(buildSystemPrompt('es')).toContain('Spanish');
    expect(buildSystemPrompt('en')).toMatch(/Never invent/);
  });
});

describe('toSources', () => {
  it('skips records without abstract, limits to 5, keeps real urls', () => {
    const results = [{ id: 1, title: 'no abstract' }, ...Array.from({ length: 8 }, (_, i) => ({ id: 100 + i, title: `T${i}`, abstract: 'x'.repeat(5000), publications: [{ publicationDate: '2021-03-04T00:00:00Z' }] }))];
    const s = toSources({ results });
    expect(s).toHaveLength(5);
    expect(s[0]).toMatchObject({ n: 1, id: 'ntrs:100', url: 'https://ntrs.nasa.gov/citations/100', published: '2021-03-04' });
    expect(s[0].abstract.length).toBe(1200);
  });
});

function deps(over: Partial<AskDeps> = {}): AskDeps & { complete: ReturnType<typeof vi.fn>; record: ReturnType<typeof vi.fn> } {
  const complete = vi.fn().mockResolvedValue({ text: '{"answer":"ok","claims":[{"text":"c","type":"confirmed","sources":[1]}]}', inputTokens: 100, outputTokens: 50, model: 'm' });
  const record = vi.fn().mockResolvedValue(undefined);
  return { provider: { complete }, retrieve: async () => sources, dailyTokenBudget: 1000,
    usage: { queriesToday: async () => 0, tokensToday: async () => 0, record }, complete, record, ...over } as never;
}
const P = { userId: 'u', plan: 'free' as const, question: 'What is Kepler?', lang: 'en' as const };

describe('ask', () => {
  it('answers, records usage and reports remaining quota', async () => {
    const d = deps();
    const r = await ask(d, P);
    expect(r.references).toHaveLength(1);
    expect(r.remainingToday).toBe(4);
    expect(d.record).toHaveBeenCalledWith({ userId: 'u', inputTokens: 100, outputTokens: 50, model: 'm' });
  });
  it('does not call the model or spend quota when no sources are found', async () => {
    const d = deps({ retrieve: async () => [] });
    const r = await ask(d, { ...P, lang: 'es' });
    expect(r.insufficient).toBe(true);
    expect(r.answer).toMatch(/No he encontrado/);
    expect(d.complete).not.toHaveBeenCalled(); expect(d.record).not.toHaveBeenCalled();
  });
  it('blocks when the plan quota or the global token budget is exhausted', async () => {
    await expect(ask(deps({ usage: { queriesToday: async () => 5, tokensToday: async () => 0, record: async () => {} } }), P)).rejects.toMatchObject({ statusCode: 429, code: 'quota_exceeded' });
    await expect(ask(deps({ usage: { queriesToday: async () => 0, tokensToday: async () => 1000, record: async () => {} } }), P)).rejects.toMatchObject({ statusCode: 503, code: 'ai_budget_reached' });
  });
  it('fails clearly when no provider is configured', async () => {
    await expect(ask(deps({ provider: null }), P)).rejects.toMatchObject({ code: 'ai_unavailable' });
  });
});

describe('anthropic provider', () => {
  const cfg = { ANTHROPIC_API_KEY: 'sk-test', AI_MODEL: 'model-x' };
  it('is disabled without a key', () => { expect(makeAnthropicProvider({ ...cfg, ANTHROPIC_API_KEY: undefined })).toBeNull(); });
  it('sends key in header, only system+user content in body, and reads usage', async () => {
    const f = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ content: [{ type: 'text', text: 'hi' }], usage: { input_tokens: 7, output_tokens: 3 }, model: 'model-x' }) });
    const r = await makeAnthropicProvider(cfg, f as never)!.complete({ system: 'S', user: 'U', maxTokens: 10 });
    expect(r).toEqual({ text: 'hi', inputTokens: 7, outputTokens: 3, model: 'model-x' });
    const [url, init] = f.mock.calls[0];
    expect(url).toBe('https://api.anthropic.com/v1/messages');
    expect(init.headers['x-api-key']).toBe('sk-test');
    expect(Object.keys(JSON.parse(init.body)).sort()).toEqual(['max_tokens', 'messages', 'model', 'system']);
  });
  it('maps provider failures without leaking details', async () => {
    const log = vi.fn();
    const f = vi.fn().mockResolvedValue({ ok: false, status: 401, json: async () => ({ secret: 'leak' }) });
    await expect(makeAnthropicProvider(cfg, f as never, log)!.complete({ system: 'S', user: 'U', maxTokens: 1 })).rejects.toMatchObject({ statusCode: 502, code: 'ai_provider_error', message: expect.not.stringContaining('leak') });
  });
});
