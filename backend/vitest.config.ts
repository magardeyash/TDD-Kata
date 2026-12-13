import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    setupFiles: ['tests/setup.ts'],
    fileParallelism: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'json-summary'],
      include: ['src/**/*.ts'],
      exclude: ['src/server.ts'],
      thresholds: {
        'src/services/**/*.ts': {
          lines: 90,
          branches: 90,
        },
        'src/domain/**/*.ts': {
          lines: 90,
          branches: 90,
        },
      },
    },
  },
});
