/**
 * Zoom for this page load: native 1x (game scale) or one of three large sizes. The starting value is the
 * "default zoom" setting (applied by main.ts: 1x or large); changing it during a question lasts until the page is reloaded.
 * `factor` multiplies each picture's usual size (a picture never grows wider than the window).
 */
export const ZOOM_LEVELS = [
  { id: '1x', label: '1×', factor: 1 },
  { id: 'large', label: 'Large', factor: 1 },
  { id: 'larger', label: 'Larger', factor: 1.75 },
  { id: 'largest', label: 'Largest', factor: 2.5 },
] as const;
export type ZoomLevel = (typeof ZOOM_LEVELS)[number]['id'];

let level = 1; // index into ZOOM_LEVELS
const listeners = new Set<() => void>();
const notify = (): void => { for (const l of [...listeners]) l(); };

export const zoom = {
  /** False only at 1x (game scale). */
  get large(): boolean { return level > 0; },
  get level(): ZoomLevel { return ZOOM_LEVELS[level]!.id; },
  get factor(): number { return ZOOM_LEVELS[level]!.factor; },
  /** true = large, false = 1x (the "default zoom" setting). */
  set(v: boolean): void { zoom.setLevel(v ? 'large' : '1x'); },
  setLevel(id: ZoomLevel): void {
    const i = ZOOM_LEVELS.findIndex((z) => z.id === id);
    if (i >= 0 && i !== level) { level = i; notify(); }
  },
  /** Next level (Z), or the previous one (Shift+Z), wrapping around. */
  step(dir: 1 | -1 = 1): void { level = (level + dir + ZOOM_LEVELS.length) % ZOOM_LEVELS.length; notify(); },
  toggle(): void { zoom.step(1); },
  subscribe(cb: () => void): () => void {
    listeners.add(cb);
    return () => listeners.delete(cb);
  },
};
