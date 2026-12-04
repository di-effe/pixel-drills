/**
 * `npm run figures -- <module-dir> [lesson-file]` renders every ```figure block of a module's lessons into one contact
 * sheet per lesson at tools/out/figures-<lesson>.png, so the pictures can be looked at without a browser.
 * Example: npm run figures -- 03-outlines
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseLesson } from '../src/core/markdown';
import '../src/generators';
import { PixelBuffer } from '../src/render/buffer';
import { renderImage } from '../src/render/image-ref';
import { encodePng } from '../tests/helpers/png';

const [mod, only] = process.argv.slice(2);
if (!mod) throw new Error('usage: npm run figures -- <module-dir> [lesson-file]');
const dir = `content/packs/core/${mod}/lessons`;
mkdirSync('tools/out', { recursive: true });
for (const file of readdirSync(dir).filter((f) => f.endsWith('.md') && (!only || f.includes(only)))) {
  const items = parseLesson(readFileSync(`${dir}/${file}`, 'utf8')).blocks.flatMap((b) => (b.kind === 'figure' ? b.items.filter((i) => i.renderer !== 'screenshot') : []));
  if (!items.length) { console.log(`${file}: no figures`); continue; }
  items.forEach((it, i) => console.log(`  ${i + 1}. ${it.caption?.slice(0, 70)}`));
  const imgs = items.map((it) => ({ it, img: renderImage({ renderer: it.renderer, params: it.params }) }));
  const scale = (w: number): number => it_scale(w);
  const it_scale = (w: number): number => Math.max(2, Math.min(8, Math.floor(150 / w)));
  const cols = 4, cell = 170, rows = Math.ceil(imgs.length / cols);
  const sheet = new PixelBuffer(cols * cell, rows * cell);
  sheet.fill([24, 24, 28]);
  imgs.forEach(({ it, img }, i) => {
    const k = it.scale ? Math.min(it.scale, scale(img.width) + 3) : scale(img.width), ox = (i % cols) * cell + 6, oy = Math.floor(i / cols) * cell + 6;
    for (let y = 0; y < img.height * k && y < cell - 8; y++) for (let x = 0; x < img.width * k && x < cell - 8; x++) {
      const px = img.get(Math.floor(x / k), Math.floor(y / k)); sheet.set(ox + x, oy + y, px.rgb, px.a);
    }
  });
  writeFileSync(`tools/out/figures-${file.replace(/\.md$/, '')}.png`, encodePng(sheet));
  console.log(`${file}: ${items.length} figures -> tools/out/figures-${file.replace(/\.md$/, '')}.png`);
}
