import pg from 'pg';
import { makeAnthropicProvider } from './ai/provider.js';
import { makeNtrsRetriever } from './ai/sources.js';
import { loadConfig } from './config.js';
import { Repo } from './repo.js';
import { buildApp } from './server.js';

const config = loadConfig();
const pool = new pg.Pool({ connectionString: config.DATABASE_URL, max: 10, ssl: config.NODE_ENV === 'production' ? { rejectUnauthorized: true } : undefined });
const app = await buildApp({ config, repo: new Repo(pool), ai: { provider: makeAnthropicProvider(config), retrieve: makeNtrsRetriever() } });
await app.listen({ port: config.PORT, host: '0.0.0.0' });
