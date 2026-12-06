export type Plan = 'free' | 'explorer' | 'professional' | 'enterprise';
export interface Limits { aiPerDay: number; research: number; favorites: number; reports: number }

// PROPOSED values: review them before launch. Enterprise limits are meant to be customised per contract.
export const LIMITS: Record<Plan, Limits> = {
  free:         { aiPerDay: 5,    research: 10,     favorites: 50,     reports: 5 },
  explorer:     { aiPerDay: 50,   research: 100,    favorites: 500,    reports: 50 },
  professional: { aiPerDay: 200,  research: 1000,   favorites: 5000,   reports: 500 },
  enterprise:   { aiPerDay: 1000, research: 10000,  favorites: 50000,  reports: 5000 },
};
export const PLAN_RANK: Record<Plan, number> = { free: 0, explorer: 1, professional: 2, enterprise: 3 };
