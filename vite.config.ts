import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // relative paths so dist/ works from any static server or sub-path
  build: { target: 'es2022' },
  test: { include: ['tests/**/*.test.ts'] },
} as Parameters<typeof defineConfig>[0]);
