/**
 * Zoom for this page load: large (learning) or native 1x (game scale). The starting value is the
 * "default zoom" setting (applied by main.ts); toggling with Z during a question is temporary.
 */
let large = true;
const listeners = new Set<() => void>();
const notify = (): void => { for (const l of [...listeners]) l(); };

export const zoom = {
  get large(): boolean { return large; },
  set(v: boolean): void { if (v !== large) { large = v; notify(); } },
  toggle(): void { large = !large; notify(); },
  subscribe(cb: () => void): () => void {
    listeners.add(cb);
    return () => listeners.delete(cb);
  },
};
