import { describe, expect, it } from 'vitest';
import { oklabL } from '../src/render/colour';
import { FORMS } from '../src/render/forms';
import type { FormId } from '../src/render/forms';
import { rampFromHex } from '../src/render/ramp';
import { renderShaded, SIZE } from '../src/render/shading';

const ramp = rampFromHex(['#2b0f1e', '#5a1a2e', '#8a2b3a', '#c9473f', '#f0874a', '#ffd98a']);
const ids = Object.keys(FORMS) as FormId[];

describe('forms', () => {
  for (const id of ids) {
    it(`${id}: has a sensible footprint, unit normals, and fits the canvas`, () => {
      const f = FORMS[id]();
      let n = 0;
      for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE; x++) {
          const s = f.surface(x, y);
          if (!s) continue;
          n++;
          expect(Math.hypot(...s.n)).toBeCloseTo(1, 3);
          expect(x).toBeGreaterThan(0);
          expect(x).toBeLessThan(SIZE - 1);
          expect(y).toBeGreaterThan(0);
          expect(y).toBeLessThan(f.shadowY + 3);
        }
      }
      expect(n).toBeGreaterThan(120);
      expect(n).toBeLessThan(SIZE * SIZE * 0.7);
    });

    it(`${id}: is deterministic and lit from the lamp side`, () => {
      const draw = (dir: number) => renderShaded({ form: FORMS[id](), ramp, dir });
      expect(Array.from(draw(7).data)).toEqual(Array.from(draw(7).data));
      // Mean luminance of the left half vs right half flips with the light.
      const half = (img: ReturnType<typeof draw>, left: boolean) => {
        let s = 0, c = 0;
        for (let y = 0; y < SIZE; y++) {
          for (let x = left ? 0 : 16; x < (left ? 16 : SIZE); x++) {
            if (!FORMS[id]().surface(x, y)) continue;
            s += oklabL(img.get(x, y).rgb); c++;
          }
        }
        return s / c;
      };
      const tl = draw(7), tr = draw(1);
      expect(half(tl, true)).toBeGreaterThan(half(tl, false));
      expect(half(tr, false)).toBeGreaterThan(half(tr, true));
    });
  }
});
