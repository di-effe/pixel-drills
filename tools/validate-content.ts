import { loadContent } from '../src/core/content';

const root = new URL('..', import.meta.url).pathname;
const c = loadContent(root);
const items = c.modules.reduce((n, m) => n + m.items.length, 0);
console.log(`modules: ${c.modules.length}, items: ${items}, palettes: ${c.palettes.length}`);
for (const w of c.warnings) console.warn(`! ${w.file}: ${w.message}`);
if (c.problems.length || (process.argv.includes('--strict') && c.warnings.length)) {
  for (const p of c.problems) console.error(`✗ ${p.file}: ${p.message}`);
  console.error(`\n${c.problems.length} problem(s), ${c.warnings.length} warning(s)`);
  process.exit(1);
}
console.log(c.warnings.length ? `content OK (${c.warnings.length} warning(s))` : 'content OK');
