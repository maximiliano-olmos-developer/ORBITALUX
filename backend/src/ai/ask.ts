import { ApiError } from '../errors.js';
import { LIMITS, type Plan } from '../plans.js';
import { buildSystemPrompt, buildUserMessage, parseModelOutput } from './prompt.js';
import type { AiProvider, AskResult, Source } from './types.js';

export interface AskDeps {
  provider: AiProvider | null;
  retrieve: (question: string) => Promise<Source[]>;
  usage: {
    queriesToday(userId: string): Promise<number>;
    tokensToday(): Promise<number>;
    record(u: { userId: string; inputTokens: number; outputTokens: number; model: string }): Promise<void>;
  };
  dailyTokenBudget: number;
}
export const MAX_OUTPUT_TOKENS = 1200;

const NO_SOURCES: Record<'en' | 'es', string> = {
  en: 'I could not find enough information in the available scientific sources to answer this reliably. Try rephrasing with more specific terms.',
  es: 'No he encontrado información suficiente en las fuentes científicas disponibles para responder con fiabilidad. Prueba a reformular la pregunta con términos más específicos.',
};

export async function ask(deps: AskDeps, p: { userId: string; plan: Plan; question: string; lang: 'en' | 'es' }): Promise<AskResult> {
  if (!deps.provider) throw new ApiError(503, 'ai_unavailable', 'The AI assistant is not available right now.');
  const limit = LIMITS[p.plan].aiPerDay;
  const used = await deps.usage.queriesToday(p.userId);
  if (used >= limit) throw new ApiError(429, 'quota_exceeded', `Daily AI limit reached for your plan (${limit}). It resets at 00:00 UTC.`);
  if ((await deps.usage.tokensToday()) >= deps.dailyTokenBudget) throw new ApiError(503, 'ai_budget_reached', 'The AI assistant is at capacity today. Try again tomorrow.');

  const sources = await deps.retrieve(p.question);
  if (sources.length === 0) { // no grounding: do not call the model, do not spend the user's quota
    return { answer: NO_SOURCES[p.lang], claims: [], references: [], insufficient: true, structured: true, plan: p.plan, remainingToday: limit - used };
  }
  const r = await deps.provider.complete({ system: buildSystemPrompt(p.lang), user: buildUserMessage(p.question, sources), maxTokens: MAX_OUTPUT_TOKENS });
  await deps.usage.record({ userId: p.userId, inputTokens: r.inputTokens, outputTokens: r.outputTokens, model: r.model });
  const parsed = parseModelOutput(r.text, sources);
  return { ...parsed, plan: p.plan, remainingToday: Math.max(0, limit - used - 1) };
}
