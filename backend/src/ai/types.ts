export interface Source { n: number; id: string; title: string; url: string; published: string | null; center: string | null; abstract: string }
export type ClaimType = 'confirmed' | 'hypothesis' | 'estimate' | 'unsupported';
export interface Claim { text: string; type: ClaimType; sources: number[] }
export interface Reference { n: number; id: string; title: string; url: string; published: string | null }
export interface AskResult {
  answer: string; claims: Claim[]; references: Reference[];
  insufficient: boolean; structured: boolean; plan: string; remainingToday: number;
}
export interface AiProvider {
  complete(req: { system: string; user: string; maxTokens: number }): Promise<{ text: string; inputTokens: number; outputTokens: number; model: string }>;
}
