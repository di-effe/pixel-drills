/** Global zoom preference: large (learning) versus native 1x (game scale). Remembered in localStorage when possible. */
const KEY = 'pixel-drills.zoom-large';
let large = true;
try {
  const v = localStorage.getItem(KEY);
  if (v !== null) large = v === '1';
} catch { /* storage blocked: keep the default */ }

const listeners = new Set<() => void>();

export const zoom = {
  get large(): boolean { return large; },
  toggle(): void {
    large = !large;
    try { localStorage.setItem(KEY, large ? '1' : '0'); } catch { /* ignore */ }
    for (const l of [...listeners]) l();
  },
  subscribe(cb: () => void): () => void {
    listeners.add(cb);
    return () => listeners.delete(cb);
  },
};
