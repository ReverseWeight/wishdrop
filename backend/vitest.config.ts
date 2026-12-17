import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? 'postgres://wishdrop:wishdrop@localhost:5432/wishdrop_test',
      JWT_ACCESS_SECRET: 'test-secret',
      ITAD_API_KEY: 'test-key',
    },
    fileParallelism: false,
  },
});
