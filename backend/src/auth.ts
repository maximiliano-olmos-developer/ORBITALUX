import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';
import type { Config } from './config.js';
import { ApiError } from './errors.js';

export interface AuthUser { id: string; email: string }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Verifies a Supabase access token. The signature, expiry and audience are checked; nothing is trusted from the client. */
export function makeVerifier(cfg: Pick<Config, 'SUPABASE_JWT_SECRET' | 'SUPABASE_JWKS_URL'>) {
  const jwks: JWTVerifyGetKey | null = cfg.SUPABASE_JWKS_URL ? createRemoteJWKSet(new URL(cfg.SUPABASE_JWKS_URL)) : null;
  const secret = cfg.SUPABASE_JWT_SECRET ? new TextEncoder().encode(cfg.SUPABASE_JWT_SECRET) : null;
  return async (token: string): Promise<AuthUser> => {
    try {
      const opts = { audience: 'authenticated' };
      const { payload } = secret
        ? await jwtVerify(token, secret, { ...opts, algorithms: ['HS256'] })
        : await jwtVerify(token, jwks!, { ...opts, algorithms: ['ES256', 'RS256'] });
      if (typeof payload.sub !== 'string' || !UUID.test(payload.sub)) throw new Error('bad sub');
      return { id: payload.sub, email: typeof payload.email === 'string' ? payload.email : '' };
    } catch {
      throw new ApiError(401, 'unauthorized', 'Sign in again to continue.');
    }
  };
}

export function bearer(header: string | undefined): string {
  const m = /^Bearer (.+)$/.exec(header ?? '');
  if (!m) throw new ApiError(401, 'unauthorized', 'Sign in to continue.');
  return m[1];
}
