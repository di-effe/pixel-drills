import { defineConfig } from 'vite';
import { parse } from 'yaml';

/** Turns `import x from './file.yaml'` into pre-parsed JSON, so the browser bundle ships no YAML parser. */
const yamlPlugin = {
  name: 'pixel-drills-yaml',
  transform(code: string, id: string) {
    if (!id.split('?')[0]!.endsWith('.yaml')) return null;
    return { code: `export default ${JSON.stringify(parse(code))};`, map: null };
  },
};

export default defineConfig({
  base: './', // relative paths so dist/ works from any static server or sub-path
  plugins: [yamlPlugin],
  build: { target: 'es2022' },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 30_000 }, // the 1,000-seed uniqueness tests take several seconds on a busy machine
} as Parameters<typeof defineConfig>[0]);
