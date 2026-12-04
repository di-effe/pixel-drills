import { Registry } from '../core/registry';
import { createRng } from '../core/rng';
import { ratioLabel } from '../graders/analysis/lines';
import type { DemoParams } from '../core/markdown';
import { drawToCanvas } from '../render/buffer';
import { buildLine, LINE_SIZE, renderLinePixels, type Flaw } from '../render/lines';
import { hsvToRgb } from '../render/colour';
import { greyHex, valueOf } from '../render/value';
import { FORMS, type FormId } from '../render/forms';
import { buildRamp } from '../render/ramp';
import { LIGHT_DIRS, LIGHT_NAMES, SIZE, shade } from '../render/shading';
import { bundledPalettes } from '../core/content-bundle';
import { gplFileName, toGpl } from '../core/palette-file';
import { el } from './dom';
import { zoom } from './zoom-state';

/** A lesson widget: fills `host` from the block's params and returns a cleanup. Lessons refer to widgets by id only. */
export type Demo = (host: HTMLElement, params: DemoParams) => () => void;
export const demos = new Registry<Demo>('demos');

/**
 * `light-stage`: a shaded form and a lamp you drag around it. The pixels are re-rendered with `shade()`
 * for the nearest of the 8 `LIGHT_DIRS`, so the bands visibly move with the light.
 * params: shape (sphere|cube|cylinder|cone|torus), dir (start index 0..7), hue (0..359).
 */
const lightStage: Demo = (host, params) => {
  const shape = (typeof params.shape === 'string' && params.shape in FORMS ? params.shape : 'sphere') as FormId;
  const hue = typeof params.hue === 'number' ? params.hue : 28;
  const ramp = buildRamp({ base: hsvToRgb([hue, 0.6, 0.7]), steps: 6, hueShift: 15, valueRange: [0.14, 1] });
  const form = FORMS[shape]();
  let dir = typeof params.dir === 'number' ? ((params.dir % 8) + 8) % 8 : 7;

  const canvas = el('canvas', { class: 'px-main demo-canvas', role: 'img', tabindex: 0, 'aria-label': 'Shaded form. Drag, or use the arrow keys, to move the lamp.' });
  const small = el('canvas', { class: 'px-preview', role: 'img', 'aria-label': '1x preview' });
  const preview = el('div', { class: 'px-preview-wrap' }, small, el('span', {}, '1×'));
  const label = el('p', { class: 'note', 'aria-live': 'polite' });
  const buttons = LIGHT_NAMES.map((name, i) => el('button', { type: 'button', 'aria-label': `Lamp ${name}`, onclick: () => set(i) }, ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][i]));

  const draw = (): void => {
    const img = shade({ form, ramp, dir }).image;
    const large = zoom.large;
    drawToCanvas(canvas, img, large ? Math.max(1, Math.floor(256 / SIZE)) : 1);
    drawToCanvas(small, img, 1);
    preview.hidden = !large;
    label.textContent = `Lamp: ${LIGHT_NAMES[dir]}. The highlight sits on the lamp side; the core shadow and the cast shadow are on the far side.`;
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === dir)));
  };
  function set(d: number): void { dir = ((d % 8) + 8) % 8; draw(); }

  // Dragging: the lamp goes to the 45° sector (of 8) the pointer is in, measured from the canvas centre.
  const fromPointer = (e: PointerEvent): void => {
    const r = canvas.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = (r.top + r.height / 2) - e.clientY;
    if (Math.hypot(dx, dy) < 4) return;
    const best = LIGHT_DIRS.reduce((bi, [lx, ly], i) => (lx * dx + ly * dy > LIGHT_DIRS[bi]![0] * dx + LIGHT_DIRS[bi]![1] * dy ? i : bi), 0);
    if (best !== dir) set(best);
  };
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); fromPointer(e); });
  canvas.addEventListener('pointermove', (e) => { if (canvas.hasPointerCapture(e.pointerId)) fromPointer(e); });
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { set(dir + 1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { set(dir - 1); e.preventDefault(); }
  });

  host.append(el('div', { class: 'demo light-stage' },
    el('div', { class: 'px-figure' }, canvas, preview),
    el('div', { class: 'controls', role: 'group', 'aria-label': 'Lamp position' }, ...buttons),
    label));
  draw();
  const off = zoom.subscribe(draw);
  return off;
};
demos.register('light-stage', lightStage);

/**
 * `line-playground`: pick a run ratio and see the line, its run lengths and its label (2:1, 3:1…).
 * "Plant a jaggy" / "Plant a double" add one flaw so the learner sees how the run list breaks.
 * params: ratio (start ratio, default 2), flaw (none | long | double: start with a flaw already planted, default none).
 */
const RATIO_CHOICES = [1, 1.5, 2, 3, 4];
const linePlayground: Demo = (host, params) => {
  let ratio = typeof params.ratio === 'number' && RATIO_CHOICES.includes(params.ratio) ? params.ratio : 2;
  let flaw: Flaw = params.flaw === 'long' || params.flaw === 'double' ? params.flaw : 'none';
  const canvas = el('canvas', { class: 'px-main demo-canvas', role: 'img', 'aria-label': 'A pixel line' });
  const small = el('canvas', { class: 'px-preview', role: 'img', 'aria-label': '1x preview' });
  const preview = el('div', { class: 'px-preview-wrap' }, small, el('span', {}, '1×'));
  const runsText = el('p', { class: 'note', 'aria-live': 'polite' });
  const ratioBtns = RATIO_CHOICES.map((r) => el('button', { type: 'button', onclick: () => { ratio = r; draw(); } }, r === 1 ? '1:1' : `${r}:1`));
  const flawBtns: [Flaw, string][] = [['none', 'Clean line'], ['long', 'Plant a jaggy'], ['double', 'Plant a double']];
  const flawEls = flawBtns.map(([f, text]) => el('button', { type: 'button', onclick: () => { flaw = f; draw(); } }, text));

  const draw = (): void => {
    // The same seed each time, so only the chosen ratio and flaw change what you see.
    const rng = createRng(7);
    let line = undefined as ReturnType<typeof buildLine>;
    for (let i = 0; i < 40 && !line; i++) line = buildLine(rng, { length: 26, ratio, flaw, layout: { steep: false, flipX: false, flipY: false } });
    if (!line) return;
    const img = renderLinePixels({ bg: '#2a2f45', fg: '#f2d16b', pixels: line.pixels.map((p) => [p.x, p.y]) });
    for (const p of line.flawPixels) img.set(p.x, p.y, [255, 110, 90]);
    drawToCanvas(canvas, img, zoom.large ? Math.floor(256 / LINE_SIZE) : 1);
    drawToCanvas(small, img, 1);
    preview.hidden = !zoom.large;
    const shown = line.runs.slice(0, 10).join(', ') + (line.runs.length > 10 ? ' …' : '');
    // For a mixed line show the working too: the ratio is the average run of the pattern (see 'How to work out the ratio of a mixed line').
    const inner = line.runs.slice(1, -1), avg = inner.reduce((a, b) => a + b, 0) / Math.max(1, inner.length);
    const mixed = flaw === 'none' && new Set(inner).size > 1;
    runsText.textContent = `Run lengths: ${shown} (ratio ${ratioLabel(line.runs)}${mixed ? `, about ${Math.round(avg * 10) / 10}:1 on average` : ''}).` +
      (flaw === 'none' ? ' One steady rhythm.' : flaw === 'long' ? ' The red run breaks the rhythm.' : ' The red pixel is a double: an extra pixel that thickens the line.');
    ratioBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(RATIO_CHOICES[i] === ratio)));
    flawEls.forEach((b, i) => b.setAttribute('aria-pressed', String(flawBtns[i]![0] === flaw)));
  };
  host.append(el('div', { class: 'demo line-playground' },
    el('p', { class: 'demo-title' }, 'Line playground'),
    el('p', { class: 'note' }, 'An interactive line. Row 1 picks the ratio; row 2 picks a clean line or plants a mistake (shown in red). The run lengths are listed under the picture.'),
    el('div', { class: 'px-figure' }, canvas, preview),
    el('div', { class: 'controls', role: 'group', 'aria-label': 'Run ratio' }, el('span', { class: 'demo-label' }, 'Ratio:'), ...ratioBtns),
    el('div', { class: 'controls', role: 'group', 'aria-label': 'Flaw' }, el('span', { class: 'demo-label' }, 'Line:'), ...flawEls),
    runsText));
  draw();
  return zoom.subscribe(draw);
};
demos.register('line-playground', linePlayground);

/**
 * `palette-library`: the ready-made palettes, each as a row of swatches with a download button (.gpl, which Aseprite
 * loads) and a copy-hex button. params: style (optional, e.g. "vivid": only palettes whose name has this word).
 */
const paletteLibrary: Demo = (host, params) => {
  const style = typeof params.style === 'string' ? params.style.toLowerCase() : '';
  const STYLE_ORDER = ['vivid', 'soft', 'muted', 'night'];
  const key = (name: string): [number, number] => { const m = /^Drills (\w+) (\d+)$/.exec(name); return m ? [STYLE_ORDER.indexOf(m[1]!.toLowerCase()), Number(m[2])] : [-1, 0]; };
  const list = bundledPalettes().filter((e) => key(e.palette.name)[0]! >= 0 && (!style || e.palette.name.toLowerCase().includes(style)))
    .sort((x, y) => key(x.palette.name)[0]! - key(y.palette.name)[0]! || key(x.palette.name)[1]! - key(y.palette.name)[1]!);
  const status = el('p', { class: 'note', role: 'status' }, '');
  const rows = list.map(({ palette }) => {
    const swatches = el('div', { class: 'pal-swatches', role: 'img', 'aria-label': `${palette.name}: ${palette.colours.length} colours` },
      ...palette.colours.map((c) => el('span', { class: 'pal-swatch', style: `background:${c}`, title: c })));
    const download = el('button', { type: 'button', class: 'small', onclick: () => {
      const url = URL.createObjectURL(new Blob([toGpl(palette)], { type: 'text/plain' }));
      const a = el('a', { href: url, download: gplFileName(palette.name) });
      document.body.append(a); a.click(); a.remove(); URL.revokeObjectURL(url);
      status.textContent = `Downloaded ${gplFileName(palette.name)}.`;
    } }, 'Download .gpl');
    const copy = el('button', { type: 'button', class: 'small', onclick: () => {
      navigator.clipboard?.writeText(palette.colours.join('\n')).then(() => { status.textContent = `Copied the ${palette.colours.length} colours of ${palette.name}.`; }, () => { status.textContent = 'Copy is not available here.'; });
    } }, 'Copy hex codes');
    return el('div', { class: 'pal-row' }, el('div', { class: 'pal-head' }, el('strong', {}, palette.name), el('span', { class: 'note' }, `${palette.colours.length} colours`), download, copy), swatches);
  });
  host.append(el('div', { class: 'pal-lib' }, ...rows, status));
  return () => {};
};
demos.register('palette-library', paletteLibrary);

/**
 * `grey-toggle`: a row of strong colours with a button that turns them to their greys (same OKLab lightness) and back.
 * The "look at that" moment: yellow turns almost white, blue turns almost black. params: colours (list of hex), names (list).
 */
const greyToggle: Demo = (host, params) => {
  const colours = (Array.isArray(params.colours) ? params.colours : ['#ffff00', '#00ffff', '#00ff00', '#ff8000', '#ff0000', '#0000ff']).map(String);
  const names = Array.isArray(params.names) ? params.names.map(String) : ['Yellow', 'Cyan', 'Green', 'Orange', 'Red', 'Blue'];
  let grey = false;
  const chips = colours.map((c, i) => {
    const label = el('span', { class: 'gt-label' }, names[i] ?? c);
    const chip = el('div', { class: 'gt-chip' }, el('span', { class: 'gt-swatch', style: `background:${c}` }), label);
    return { chip, swatch: chip.querySelector('.gt-swatch') as HTMLElement, label, c, name: names[i] ?? c };
  });
  const btn = el('button', { type: 'button', 'aria-pressed': 'false', onclick: () => { grey = !grey; paint(); } }) as HTMLButtonElement;
  const paint = (): void => {
    btn.textContent = grey ? 'Show the colours' : 'Show in grey';
    btn.setAttribute('aria-pressed', String(grey));
    for (const k of chips) {
      k.swatch.style.background = grey ? greyHex(k.c) : k.c;
      k.label.textContent = grey ? `${k.name}: ${Math.round(valueOf(k.c) * 100)}%` : k.name;
    }
  };
  paint();
  host.append(el('div', { class: 'gt' }, el('div', { class: 'gt-row' }, ...chips.map((k) => k.chip)), el('p', {}, btn),
    el('p', { class: 'note' }, 'The percentage is the OKLab lightness L: 0% is black, 100% is white.')));
  return () => {};
};
demos.register('grey-toggle', greyToggle);
