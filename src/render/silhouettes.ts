import type { Rng } from '../core/rng';
import type { Pixel } from '../graders/analysis/lines';
import { LINE_SIZE } from './lines';

/**
 * Silhouette builder for `silhouette-guess` (module M02): objects made only from primitives (rectangles, discs,
 * triangles), with sizes drawn from the rng. Everything is drawn on the 32x32 drill canvas as a flat one-colour shape.
 * `k` (0.6 to 1) scales the object: smaller means fewer pixels to read it from.
 */
export type ObjectId = 'tree' | 'pine' | 'house' | 'mushroom' | 'snowman' | 'potion' | 'sword' | 'rocket';

class Canvas {
  readonly on = new Set<string>();
  rect(x: number, y: number, w: number, h: number): void { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.on.add(`${x + i},${y + j}`); }
  /** Disc with centre (cx, cy) in pixel-edge coordinates; `onlyTop` keeps the upper half (a dome). */
  disc(cx: number, cy: number, r: number, onlyTop = false): void {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r && (!onlyTop || y + 0.5 <= cy)) this.on.add(`${x},${y}`);
    }
  }
  /** Triangle pointing up: apex at (cx, top), `w` wide at the bottom, `h` tall. */
  tri(cx: number, top: number, w: number, h: number): void {
    for (let j = 0; j < h; j++) {
      const rowW = Math.max(1, Math.round((w * (j + 0.5)) / h));
      this.rect(Math.round(cx - rowW / 2), top + j, rowW, 1);
    }
  }
}

interface ObjectDef { name: string; feature: string; group: 'round' | 'pointy'; draw: (c: Canvas, rng: Rng, k: number) => void }
const s = (n: number, k: number) => Math.max(1, Math.round(n * k));
const GROUND = 29;

export const OBJECTS: Record<ObjectId, ObjectDef> = {
  tree: { name: 'tree', feature: 'a round crown on a thin trunk', group: 'round', draw(c, rng, k) {
    const tw = s(rng.int(2, 4), k), th = s(rng.int(6, 9), k), r = s(rng.int(7, 10), k);
    c.rect(16 - Math.floor(tw / 2), GROUND - th, tw, th); c.disc(16, GROUND - th - r + 2, r);
  } },
  pine: { name: 'pine tree', feature: 'stacked triangles that narrow toward the top', group: 'pointy', draw(c, rng, k) {
    const tiers = rng.int(2, 3), tw = s(2, k), th = s(4, k), w = s(rng.int(14, 18), k), h = s(rng.int(6, 8), k);
    c.rect(16 - 1, GROUND - th, tw, th);
    for (let t = 0; t < tiers; t++) c.tri(16, GROUND - th - h - t * Math.round(h * 0.7), Math.round(w * (1 - t * 0.28)), h);
  } },
  house: { name: 'house', feature: 'a box with a triangular roof', group: 'pointy', draw(c, rng, k) {
    const w = s(rng.int(14, 20), k), h = s(rng.int(9, 12), k), roof = s(rng.int(6, 9), k), x = 16 - Math.floor(w / 2);
    c.rect(x, GROUND - h, w, h); c.tri(16, GROUND - h - roof, w + 2, roof);
    if (rng.chance(0.6)) c.rect(x + w - 4, GROUND - h - roof - 1, 2, s(4, k));
  } },
  mushroom: { name: 'mushroom', feature: 'a wide dome on a short stem', group: 'round', draw(c, rng, k) {
    const r = s(rng.int(8, 11), k), sw = s(rng.int(5, 7), k), sh = s(rng.int(6, 9), k);
    c.rect(16 - Math.floor(sw / 2), GROUND - sh, sw, sh); c.disc(16, GROUND - sh + 1, r, true);
  } },
  snowman: { name: 'snowman', feature: 'three stacked discs, shrinking toward the top', group: 'round', draw(c, rng, k) {
    const r1 = s(rng.int(7, 9), k), r2 = Math.round(r1 * 0.72), r3 = Math.round(r1 * 0.5);
    c.disc(16, GROUND - r1, r1); c.disc(16, GROUND - 2 * r1 - r2 + 3, r2); c.disc(16, GROUND - 2 * r1 - 2 * r2 - r3 + 5, r3);
  } },
  potion: { name: 'potion bottle', feature: 'a round flask with a narrow neck and a cork', group: 'round', draw(c, rng, k) {
    const r = s(rng.int(7, 9), k), nw = s(4, k), nh = s(rng.int(5, 7), k);
    c.disc(16, GROUND - r, r); c.rect(16 - Math.floor(nw / 2), GROUND - 2 * r - nh + 2, nw, nh); c.rect(16 - Math.floor(nw / 2) - 1, GROUND - 2 * r - nh, nw + 2, 2);
  } },
  sword: { name: 'sword', feature: 'a long thin blade with a crossguard', group: 'pointy', draw(c, rng, k) {
    const bl = s(rng.int(16, 20), k), gw = s(rng.int(8, 11), k), gl = s(5, k);
    c.tri(16, GROUND - gl - 2 - bl, 3, bl); c.rect(16 - Math.floor(gw / 2), GROUND - gl - 2, gw, 2);
    c.rect(16, GROUND - gl, 1, gl); c.disc(16, GROUND, 1.5);
  } },
  rocket: { name: 'rocket', feature: 'a pointed nose, a tall body and two fins', group: 'pointy', draw(c, rng, k) {
    // Fins must stick out clearly past the body (up to 3 px, scaled), and a narrower nozzle sits under it: without
    // these the fins merged with the body into one smooth cone and the shape read as a tree or a cone, not a rocket.
    const w = s(rng.int(6, 8), k), bh = s(rng.int(12, 14), k), nose = s(rng.int(6, 8), k), fin = s(rng.int(6, 8), k), out = s(3, k);
    const left = 16 - Math.floor(w / 2), right = left + w, top = GROUND - bh - 2;
    c.rect(left, top, w, bh); c.tri(16, top - nose, w, nose);
    for (let j = 0; j < fin; j++) {
      const ext = Math.max(out - 1, Math.round((out * (j + 1)) / fin)), y = GROUND - fin + j; // fins reach the ground, past the body
      c.rect(left - ext, y, ext, 1); c.rect(right, y, ext, 1);
    }
    c.rect(16 - Math.max(1, Math.floor(w / 4)), GROUND - 2, Math.max(2, Math.floor(w / 2)), 1);
  } },
};
export const OBJECT_IDS = Object.keys(OBJECTS) as ObjectId[];

/** Pixels of the object, clipped to the canvas and nudged sideways by `dx`. */
export function buildSilhouette(rng: Rng, id: ObjectId, k: number, dx: number): Pixel[] {
  const c = new Canvas();
  OBJECTS[id].draw(c, rng, k);
  return [...c.on].map((q) => { const [x, y] = q.split(',').map(Number); return { x: x! + dx, y: y! }; })
    .filter((p) => p.x >= 0 && p.x < LINE_SIZE && p.y >= 0 && p.y < LINE_SIZE);
}
