import { defineConfig } from 'vitest/config';
// DB tests share one database, so test files run one at a time.
export default defineConfig({ test: { include: ['tests/**/*.test.ts'], fileParallelism: false, testTimeout: 20000 } });
