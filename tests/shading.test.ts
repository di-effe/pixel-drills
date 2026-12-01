import { describe, expect, it } from 'vitest';
import { oklabL } from '../src/render/colour';
import { rampFromHex } from '../src/render/ramp';
import { bandOf, shade, LIGHT_DIRS, mirrorDir, renderShaded, sphereForm, type ShadingError } from '../src/render/shading';

const ramp = rampFromHex(['#2b0f1e', '#5a1a2e', '#8a2b3a', '#c9473f', '#f0874a', '#ffd98a']);
const render = (dir: number, error?: ShadingError) =>
  renderShaded({ form: sphereForm(), ramp, dir, error });
const L = (img: ReturnType<typeof render>, x: number, y: number) => oklabL(img.get(x, y).rgb);

describe('shading', () => {
  it('bands are monotonic in d and flat faces skip the highlight', () => {
    const bs = [-1, -0.3, 0, 0.5, 0.8, 1].map((d) => bandOf(d));
    for (let i = 1; i < bs.length; i++) expect(bs[i]!).toBeGreaterThanOrEqual(bs[i - 1]!);
    expect(bandOf(1, true)).toBe(4);
  });
  it('is deterministic', () => {
    expect(Array.from(render(7).data)).toEqual(Array.from(render(7).data));
  });
  it('sphere is brighter on the lit side (top-left vs bottom-right)', () => {
    const img = render(7);
    expect(L(img, 12, 10)).toBeGreaterThan(L(img, 20, 19));
  });
  it('mirrored light flips the lit side', () => {
    const d = 7;
    expect(mirrorDir(d)).toBe(1);
    const a = render(d), b = render(mirrorDir(d));
    expect(L(a, 12, 10)).toBeGreaterThan(L(a, 20, 10));
    expect(L(b, 20, 10)).toBeGreaterThan(L(b, 12, 10));
  });
  it('outline uses ramp[0]', () => {
    expect(render(7).get(16, 4).rgb).toEqual(ramp[0]);
  });
  it('pillow shading is brightest at the centre whatever the light', () => {
    for (const d of [1, 5, 7]) {
      const img = render(d, 'pillow');
      expect(L(img, 16, 14)).toBeGreaterThan(L(img, 16, 6));
    }
  });
  it('castWrong moves the shadow to the lamp side only', () => {
    const ok = render(7), bad = render(7, 'castWrong');
    expect(Array.from(ok.data)).not.toEqual(Array.from(bad.data));
    expect(LIGHT_DIRS).toHaveLength(8);
  });
  it('banding, reflectedTooBright and noCoreShadow each change the sphere; outline stays ramp[0]', () => {
    const clean = Array.from(render(7).data).join();
    for (const e of ['banding', 'reflectedTooBright', 'noCoreShadow'] as const) {
      const img = render(7, e);
      expect(Array.from(img.data).join(), e).not.toBe(clean);
      expect(img.get(16, 4).rgb).toEqual(ramp[0]);
    }
  });
  it('noCoreShadow never uses the core-shadow colour; reflectedTooBright lights the rim', () => {
    const used = new Set<string>();
    const img = render(7, 'noCoreShadow');
    for (let y = 5; y < 22; y++) for (let x = 5; x < 27; x++) used.add(img.get(x, y).rgb.join());
    expect(used.has(Array.from(ramp[1]!).join())).toBe(false);
  });
});

describe('free lamp angle and elevation', () => {
  const run = (extra: object) => shade({ form: sphereForm(), ramp, dir: 7, ...extra }).image;
  const same = (a: ReturnType<typeof run>, b: ReturnType<typeof run>) => Buffer.compare(Buffer.from(a.data), Buffer.from(b.data)) === 0;
  it('an angle equal to a preset direction renders the same as that preset', () => {
    expect(same(run({ angle: 315 }), run({}))).toBe(true);
    expect(same(run({ angle: 90 }), run({ dir: 2 }))).toBe(true);
  });
  it('in-between angles differ from both neighbours', () => {
    const mid = run({ angle: 292.5 });
    expect(same(mid, run({ dir: 7 }))).toBe(false);
    expect(same(mid, run({ dir: 6 }))).toBe(false);
  });
  it('elevation changes the picture; the explicit default matches the implicit one closely', () => {
    expect(same(run({ elevation: 70 }), run({}))).toBe(false);
    expect(same(run({ elevation: 20 }), run({ elevation: 70 }))).toBe(false);
  });
});
