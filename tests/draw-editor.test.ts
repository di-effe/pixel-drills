import { describe, expect, it } from 'vitest';
import { draftFromJson, draftToJson, editorConfig, imageToCells } from '../src/exercises/editor-config';
import { PixelBuffer } from '../src/render/buffer';
import {
  MAX_DRAW_SIZE, addPaletteColour, createEditor, fillRegion, floodFill, paintCells, rectCells, redo, setPaletteColour, toImage, undo,
} from '../src/ui/mini-editor-model';

const pal = (ref: string | undefined, colours = ['#112233', '#445566']) => (_: string) => (ref ? { name: 'p', colours, source: '', author: '', licence: '' } : undefined);

describe('editor model: shapes, fill, palette', () => {
  it('rectCells gives an outline or a filled box, whatever the drag direction', () => {
    expect(rectCells(0, 0, 3, 2, true)).toHaveLength(12);
    expect(rectCells(3, 2, 0, 0, false)).toHaveLength(10); // 12 - 2 inner cells
    expect(rectCells(2, 2, 2, 2, false)).toEqual([[2, 2]]);
  });
  it('paintCells is one undo step and a no-op leaves none', () => {
    const s = createEditor(8, 8, ['#000000', '#ffffff']);
    expect(paintCells(s, rectCells(1, 1, 3, 3, true), 1)).toBe(true);
    expect(s.undo).toHaveLength(1);
    expect(paintCells(s, rectCells(1, 1, 3, 3, true), 1)).toBe(false);
    expect(s.undo).toHaveLength(1);
    expect(undo(s)).toBe(true);
    expect(s.cells.every((c) => c === 0)).toBe(true);
    expect(redo(s)).toBe(true);
  });
  it('fill stays inside its region and ignores out-of-grid clicks', () => {
    const s = createEditor(5, 5, ['#000000', '#ffffff']);
    paintCells(s, rectCells(0, 2, 4, 2, false), 1); // a full row splits the grid
    expect(fillRegion(s, 0, 0)).toHaveLength(10);
    expect(floodFill(s, 0, 0, 2)).toBe(true);
    expect(s.cells[4 * 5]).toBe(0);
    expect(s.cells[0]).toBe(2);
    expect(fillRegion(s, 9, 9)).toEqual([]);
  });
  it('fill on a diagonal does not leak (4-connected)', () => {
    const s = createEditor(3, 3, ['#000000'], [0, 1, 0, 1, 0, 1, 0, 1, 0]);
    expect(fillRegion(s, 0, 0)).toHaveLength(1);
  });
  it('palette edits recolour a slot, add slots up to the max, reject bad input', () => {
    const s = createEditor(2, 2, ['#000000'], [1, 0, 1, 0]);
    expect(setPaletteColour(s, 1, '#FF0000')).toBe(true);
    expect(toImage(s).get(0, 0).rgb).toEqual([255, 0, 0]);
    expect(setPaletteColour(s, 1, 'red')).toBe(false);
    expect(setPaletteColour(s, 2, '#00ff00')).toBe(false);
    expect(addPaletteColour(s, '#00ff00', 2)).toBe(2);
    expect(addPaletteColour(s, '#0000ff', 2)).toBe(0); // full
  });
  it('canvas limit is 64 for the exercise editor, 32 by default', () => {
    expect(() => createEditor(40, 40, ['#000000'])).toThrow();
    expect(() => createEditor(MAX_DRAW_SIZE, MAX_DRAW_SIZE, ['#000000'], undefined, MAX_DRAW_SIZE)).not.toThrow();
  });
});

describe('editorConfig', () => {
  it('is not offered for a scaled-export exercise (integer-scale check)', () => {
    const c = editorConfig({ canvas: { w: 64, h: 64 }, palette: 'any, max 4 colours', autoChecks: [{ grader: 'integer-scale' }] }, pal(undefined));
    expect(c.available).toBe(false);
    expect(c.reason).toMatch(/1x/);
  });
  it('free palette: reads "max N colours"', () => {
    const c = editorConfig({ canvas: { w: 16, h: 16 }, palette: 'any, max 6 colours' }, pal(undefined));
    expect(c).toMatchObject({ available: true, max: 6 });
    expect(c.fixed).toBeUndefined();
    expect(c.start).toHaveLength(4);
    expect(editorConfig({ canvas: { w: 16, h: 16 }, palette: 'any, max 1 colour' }, pal(undefined)).start).toHaveLength(1);
    expect(editorConfig({ canvas: { w: 16, h: 16 } }, pal(undefined)).max).toBe(16);
  });
  it('palette file: fixed colours, lowercase', () => {
    const c = editorConfig({ canvas: { w: 32, h: 32 }, palette: 'content/palettes/x.yaml#red' }, pal('x', ['#AABBCC', '#001122']));
    expect(c).toMatchObject({ available: true, fixed: ['#aabbcc', '#001122'], max: 2 });
  });
  it('missing palette file and big canvases are not offered, with a reason', () => {
    expect(editorConfig({ canvas: { w: 16, h: 16 }, palette: 'content/palettes/x.yaml' }, pal(undefined))).toMatchObject({ available: false });
    const big = editorConfig({ canvas: { w: 160, h: 144 }, palette: 'any, max 24 colours' }, pal(undefined));
    expect(big.available).toBe(false);
    expect(big.reason).toContain('160×144');
  });
});

describe('drafts and PNG import', () => {
  const want = { w: 2, h: 2, max: 4 };
  it('a draft round-trips; wrong size, bad colours or bad cells are rejected', () => {
    const d = { w: 2, h: 2, palette: ['#000000', '#ffffff'], cells: [0, 1, 2, 1] };
    expect(draftFromJson(draftToJson(d), want)).toEqual(d);
    expect(draftFromJson(draftToJson({ ...d, w: 3 }), want)).toBeUndefined();
    expect(draftFromJson(draftToJson({ ...d, palette: ['red'] }), want)).toBeUndefined();
    expect(draftFromJson(draftToJson({ ...d, cells: [0, 1, 3, 1] }), want)).toBeUndefined();
    expect(draftFromJson(draftToJson({ ...d, palette: ['#000000', '#111111', '#222222', '#333333', '#444444'] }), want)).toBeUndefined();
    expect(draftFromJson('not json', want)).toBeUndefined();
    expect(draftFromJson(null, want)).toBeUndefined();
  });
  const png = (): PixelBuffer => { const b = new PixelBuffer(2, 2); b.set(0, 0, [255, 0, 0]); b.set(1, 0, [0, 255, 0]); b.set(0, 1, [255, 0, 0]); return b; };
  it('imports a free-palette PNG: colours by first appearance, transparent = empty', () => {
    const r = imageToCells(png(), { w: 2, h: 2, max: 4 });
    expect(r).toEqual({ ok: true, palette: ['#ff0000', '#00ff00'], cells: [1, 2, 1, 0] });
  });
  it('rejects wrong size, too many colours, colours outside a fixed palette', () => {
    expect(imageToCells(png(), { w: 3, h: 2, max: 4 }).ok).toBe(false);
    expect(imageToCells(png(), { w: 2, h: 2, max: 1 }).ok).toBe(false);
    expect(imageToCells(png(), { w: 2, h: 2, max: 2, fixed: ['#ff0000', '#0000ff'] }).ok).toBe(false);
    expect(imageToCells(png(), { w: 2, h: 2, max: 2, fixed: ['#ff0000', '#00ff00'] }).ok).toBe(true);
  });
});
