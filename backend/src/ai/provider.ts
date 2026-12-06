import type { Config } from '../config.js';
import { ApiError } from '../errors.js';
import type { AiProvider } from './types.js';

/** Anthropic Messages API. The key lives only on the server. Sends the question and source abstracts, nothing about the user. */
export function makeAnthropicProvider(cfg: Pick<Config, 'ANTHROPIC_API_KEY' | 'AI_MODEL'>, fetchImpl: typeof fetch = fetch, log: (m: string) => void = console.error): AiProvider | null {
  if (!cfg.ANTHROPIC_API_KEY) return null;
  return {
    async complete({ system, user, maxTokens }) {
      let res: Response;
      try {
        res = await fetchImpl('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-api-key': cfg.ANTHROPIC_API_KEY!, 'anthropic-version': '2023-06-01' },
          body: JSON.stringify({ model: cfg.AI_MODEL, max_tokens: maxTokens, system, messages: [{ role: 'user', content: user }] }),
          signal: AbortSignal.timeout(60_000),
        });
      } catch { throw new ApiError(502, 'ai_provider_error', 'The AI service could not be reached. Try again in a moment.'); }
      if (!res.ok) { log(`[ai] provider status ${res.status}`); throw new ApiError(502, 'ai_provider_error', 'The AI service returned an error. Try again later.'); }
      const j = (await res.json().catch(() => null)) as { content?: { type: string; text?: string }[]; usage?: { input_tokens?: number; output_tokens?: number }; model?: string } | null;
      const text = j?.content?.filter((b) => b.type === 'text').map((b) => b.text ?? '').join('') ?? '';
      if (!text) throw new ApiError(502, 'ai_provider_error', 'The AI service returned an empty answer.');
      return { text, inputTokens: j?.usage?.input_tokens ?? 0, outputTokens: j?.usage?.output_tokens ?? 0, model: j?.model ?? cfg.AI_MODEL };
    },
  };
}
