/**
 * `npm run preview -- <generatorId> [count] [difficulty]` renders a contact sheet to
 * tools/out/<id>.png so a human (or Claude) can look at the output.
 * Each generator needs a case in `renderInstance` below.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { createRng } from '../src/core/rng';
import { generators } from '../src/core/registry';
import '../src/generators';
import { renderImage } from '../src/render/image-ref';
import type { DirRingPayload } from '../src/generators/light-direction';
import type { LightPickPayload } from '../src/generators/light-pick-correct';
import type { SpotErrorPayload } from '../src/generators/shading-spot-error';
import { PixelBuffer } from '../src/render/buffer';
import type { QuestionInstance } from '../src/core/types';

function crc32(buf: Uint8Array): number {
  let c, crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = (crc ^ buf[i]!) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  out.set(data, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}
export function encodePng(b: PixelBuffer): Buffer {
  const raw = Buffer.alloc((b.width * 4 + 1) * b.height);
  for (let y = 0; y < b.height; y++) {
    raw[y * (b.width * 4 + 1)] = 0;
    raw.set(b.data.subarray(y * b.width * 4, (y + 1) * b.width * 4), y * (b.width * 4 + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(b.width, 0); ihdr.writeUInt32BE(b.height, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', new Uint8Array(0)),
  ]);
}

import { toDisplay as require_toDisplay } from '../src/ui/mini-editor-model';

function renderInstance(id: string, q: QuestionInstance): PixelBuffer {
  if (id === 'light-direction') return renderImage((q.payload as DirRingPayload).image);
  if (id === 'tone-click' || id === 'line-ratio-jaggies' || id === 'doubles-click' || id === 'curve-click-bump' || id === 'circle-click-bump' || id === 'outline-doubles-click' || id === 'aa-click-missing' || id === 'orphans-click' || id === 'seam-spot') {
    // The target area is tinted bright green so the sheet shows what the answer is.
    const img = renderImage((q.payload as import('../src/questions/click-pixel').ClickPixelPayload).image).scaled(1);
    for (const px of (q.answer as import('../src/questions/click-pixel').ClickPixelAnswer).regions[0]!) img.set(px.x, px.y, [40, 255, 120]);
    return img;
  }
  if (id === 'multi-object-consistency' || id === 'view-consistency-spot' || id === 'view-mix-spot' || id === 'item-set-inconsistent') {
    // A green strip under the odd object shows the answer.
    const img = renderImage((q.payload as import('../src/questions/click-pixel').ClickPixelPayload).image);
    const out = new PixelBuffer(img.width, img.height + 3);
    out.fill([24, 24, 24]);
    for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) { const c = img.get(x, y); out.set(x, y, c.rgb, c.a); }
    const odd = Math.floor((q.answer as import('../src/questions/click-pixel').ClickPixelAnswer).regions[0]![0]!.x / (id === 'view-consistency-spot' ? 16 : id === 'view-mix-spot' ? 24 : 32));
    const cw = id === 'view-consistency-spot' ? 16 : id === 'view-mix-spot' ? 24 : 32;
    for (let x = odd * cw; x < odd * cw + cw; x++) for (let y = img.height + 1; y < img.height + 3; y++) out.set(x, y, [60, 220, 90]);
    return out;
  }
  if (id === 'shading-spot-error' || id === 'light-elevation') return renderImage((q.payload as SpotErrorPayload).image);
  if (id === 'light-pick-correct' || id === 'line-pick-clean' || id === 'curve-monotonic' || id === 'circle-pick-best' || id === 'selout-pick-correct' || id === 'value-extreme' || id === 'ramp-pick-best' || id === 'dither-good-bad' || id === 'noise-ab' || id === 'font-legibility-ab' || id === 'scale-crisp-pick' || id === 'nine-slice-spot' || id === 'hud-contrast-ab' || id === 'iso-line-pick' || id === 'anim-arc-check' || id === 'silhouette-readability-ab' || id === 'depth-pick-correct' || id === 'contrast-separation-ab' || id === 'tile-wrap-pick' || id === 'repetition-ab' || id === 'item-set-pick-fit' || id === 'icon-readability-ab' || id === 'aa-pick-correct' || id === 'grayscale-match' || id === 'readability-ab') {
    // One row of the 4 options; the correct one gets a green strip along the bottom.
    const p = q.payload as LightPickPayload;
    const imgs = p.options.map((o) => renderImage(o.image));
    const cw = Math.max(...imgs.map((im) => im.width)), ch = Math.max(...imgs.map((im) => im.height)); // options may differ in size
    const row = new PixelBuffer(imgs.length * (cw + 2), ch + 4);
    row.fill([24, 24, 24]);
    imgs.forEach((im, i) => {
      for (let y = 0; y < im.height; y++) for (let x = 0; x < im.width; x++) {
        const px = im.get(x, y); row.set(i * (cw + 2) + 1 + x, y, px.rgb, px.a);
      }
      if (p.options[i]!.id === ((q.answer as { pick?: string }).pick ?? q.answer)) for (let x = 0; x < im.width; x++) row.set(i * (cw + 2) + 1 + x, ch + 2, [60, 220, 90]);
    });
    return row;
  }
  if (id === 'draw-circle' || id === 'draw-line-ratio') {
    // The stored solution on its stage: what a passing drawing looks like.
    const f = q.payload as import('../src/ui/mini-editor').EditorPayload;
    return require_toDisplay({ ...f, cells: (q.answer as { solution: number[] }).solution }, f.bg);
  }
  if (id === 'fix-line' || id === 'fix-orphans') {
    // The flawed drawing on its stage; the repaired line is not shown (the test proves it exists).
    const f = q.payload as import('../src/questions/fix-pixels').FixPixelsPayload;
    return require_toDisplay(f, f.bg);
  }
  if (id === 'anim-wrong-frame' || id === 'anim-order-frames') {
    // All frames in a row, in playing order; the odd one (wrong-frame) gets a green strip below.
    const p = q.payload as { frames?: { id: string; image: import('../src/render/image-ref').ImageRef }[]; items?: { id: string; image: import('../src/render/image-ref').ImageRef }[] };
    const list = p.frames ?? (q.answer as string[]).map((a) => p.items!.find((it) => it.id === a)!);
    const imgs = list.map((f) => renderImage(f.image));
    const row = new PixelBuffer(imgs.length * (imgs[0]!.width + 2), imgs[0]!.height + 4);
    row.fill([24, 24, 24]);
    imgs.forEach((im, i) => {
      for (let y = 0; y < im.height; y++) for (let x = 0; x < im.width; x++) { const px = im.get(x, y); row.set(i * (im.width + 2) + 1 + x, y, px.rgb, px.a); }
      if (list[i]!.id === q.answer) for (let x = 0; x < im.width; x++) row.set(i * (im.width + 2) + 1 + x, im.height + 2, [60, 220, 90]);
    });
    return row;
  }
  if (id === 'slider-luminance' || id === 'dither-percentage') return renderImage((q.payload as { image: import('../src/render/image-ref').ImageRef }).image);
  if (id === 'depth-order' || id === 'value-order' || id === 'temperature-sort') {
    // The items in the correct order, left to right.
    const p = q.payload as { items: { id: string; image: import('../src/render/image-ref').ImageRef }[] };
    const imgs = (q.answer as string[]).map((a) => renderImage(p.items.find((it) => it.id === a)!.image));
    const row = new PixelBuffer(imgs.length * (imgs[0]!.width + 2), imgs[0]!.height + 2);
    row.fill([24, 24, 24]);
    imgs.forEach((im, i) => { for (let y = 0; y < im.height; y++) for (let x = 0; x < im.width; x++) { const px = im.get(x, y); row.set(i * (im.width + 2) + 1 + x, 1 + y, px.rgb, px.a); } });
    return row;
  }
  if (id === 'outline-style-identify' || id === 'harmony-identify' || id === 'dither-identify-pattern' || id === 'aa-overdone-spot' || id === 'material-identify' || id === 'view-identify' || id === 'proportion-identify') return renderImage((q.payload as SpotErrorPayload).image);
  if (id === 'mixed-pixels-spot') {
    // A green strip under the odd sprite shows the answer.
    const img = renderImage((q.payload as import('../src/questions/click-pixel').ClickPixelPayload).image);
    const out = new PixelBuffer(img.width, img.height + 3);
    out.fill([24, 24, 24]);
    for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) { const c = img.get(x, y); out.set(x, y, c.rgb, c.a); }
    for (const px of (q.answer as import('../src/questions/click-pixel').ClickPixelAnswer).regions[0]!) for (let y = img.height + 1; y < img.height + 3; y++) out.set(px.x, y, [60, 220, 90]);
    return out;
  }
  if (id === 'scale-fit') return renderImage({ renderer: 'scaled-sprite', params: { sprite: 'coin', factor: 1 } }); // text only; a placeholder tile
  if (id === 'silhouette-guess') return renderImage((q.payload as { figure: import('../src/render/image-ref').ImageRef }).figure);
  throw new Error(`preview-generator: no renderer for "${id}"`);
}

const [id, countArg, diffArg] = process.argv.slice(2);
if (!id) throw new Error('usage: npm run preview -- <generatorId> [count] [difficulty]');
const count = Number(countArg ?? 24), difficulty = Number(diffArg ?? 5), scale = id.startsWith('anim-') && id !== 'anim-arc-check' ? 2 : 4, cols = id.startsWith('anim-') && id !== 'anim-arc-check' ? 1 : 3;
const gen = generators.get(id);
const imgs = Array.from({ length: count }, (_, i) =>
  renderInstance(id, gen(createRng(i + 1), { seed: i + 1, difficulty }, { source: 'preview' })).scaled(scale));
const w = Math.max(...imgs.map((im) => im.width)), h = Math.max(...imgs.map((im) => im.height)), pad = 4, rows = Math.ceil(count / cols);
const sheet = new PixelBuffer(cols * (w + pad) + pad, rows * (h + pad) + pad);
sheet.fill([24, 24, 24]);
imgs.forEach((im, i) => {
  const ox = pad + (i % cols) * (w + pad), oy = pad + Math.floor(i / cols) * (h + pad);
  for (let y = 0; y < im.height; y++) for (let x = 0; x < im.width; x++) {
    const p = im.get(x, y); sheet.set(ox + x, oy + y, p.rgb, p.a);
  }
});
mkdirSync('tools/out', { recursive: true });
writeFileSync(`tools/out/${id}.png`, encodePng(sheet));
console.log(`wrote tools/out/${id}.png (${count} samples, difficulty ${difficulty})`);
