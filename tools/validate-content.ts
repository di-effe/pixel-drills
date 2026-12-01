import { loadContent } from '../src/core/content';

const root = new URL('..', import.meta.url).pathname;
const c = loadContent(root);
const items = c.modules.reduce((n, m) => n + m.items.length, 0);
console.log(`modules: ${c.modules.length}, items: ${items}, palettes: ${c.palettes.length}`);
if (c.problems.length) {
  for (const p of c.problems) console.error(`✗ ${p.file}: ${p.message}`);
  console.error(`\n${c.problems.length} problem(s)`);
  process.exit(1);
}
console.log('content OK');
