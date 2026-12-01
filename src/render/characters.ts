import { blank, type Grid } from './clusters';

/**
 * Simple procedural characters for module M13, as Grids drawn with the `cluster-art` renderer.
 * Values: 0 stage, 1 shirt, 2 skin, 3 trousers, 4 eye. Built from rectangles on purpose: the drills are about
 * proportions, poses and views, not about rendering detail.
 */
export interface FigureOpts {
  /** Canvas size (the figure is as tall as the canvas and centred). */
  w: number; h: number;
  /** Total height in heads. */
  heads: number;
  view: 'front' | 'side';
  /** Front view only: how many pixels each arm sticks out sideways (0 = hugging the torso). */
  spread?: number;
  /** Front view only: pixels of space between the legs (0 = legs merge into one block). */
  legGap?: number;
  /** Side view: torso width as a share of the front-view torso (default 0.6). */
  narrow?: number;
}

export const headPx = (h: number, heads: number): number => Math.max(2, Math.round(h / heads));

export function figure(o: FigureOpts): Grid {
  const g = blank(o.w, o.h), hh = headPx(o.h, o.heads), hw = hh, cx = Math.floor(o.w / 2);
  const th = Math.max(2, Math.round((o.h - hh) * 0.45));
  const shoulder = o.heads >= 6 ? 1.6 : o.heads >= 4 ? 1.2 : 0.9;
  const tw = Math.max(3, Math.round(hw * shoulder));
  const rect = (x: number, y: number, w: number, h: number, v: number) => {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (g[yy]?.[xx] === 0) g[yy]![xx] = v;
  };
  const hx = cx - Math.floor(hw / 2);
  const legsTop = hh + th, legsH = o.h - legsTop;
  rect(hx, 0, hw, hh, 2);
  if (o.view === 'front') {
    const x0 = cx - Math.floor(tw / 2), s = o.spread ?? 0, gap = o.legGap ?? 1;
    rect(x0, hh, tw, th, 1);
    if (s === 0) { rect(x0 - 1, hh, 1, th, 1); rect(x0 + tw, hh, 1, th, 1); }
    else { rect(x0 - s, hh, s, 2, 1); rect(x0 + tw, hh, s, 2, 1); }
    const lw = Math.max(1, Math.floor((tw - gap) / 2));
    if (gap === 0) rect(x0, legsTop, tw, legsH, 3);
    else { rect(x0, legsTop, lw, legsH, 3); rect(x0 + tw - lw, legsTop, lw, legsH, 3); }
    if (hw >= 3) { g[Math.floor(hh / 2)]![hx + 1] = 4; g[Math.floor(hh / 2)]![hx + hw - 2] = 4; }
  } else {
    const sw = Math.max(2, Math.round(tw * (o.narrow ?? 0.6))), x0 = cx - Math.floor(sw / 2);
    rect(x0, hh, sw, th, 1);
    rect(x0 + sw - 1, hh + 1, 1, th - 1, 2); // the near arm, on the facing side
    rect(x0, legsTop, sw, legsH, 3);
    rect(x0 + sw, o.h - 1, 1, 1, 3); // toe
    if (hw >= 3) g[Math.floor(hh / 2)]![hx + hw - 2] = 4;
  }
  return g;
}
