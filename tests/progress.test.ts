import { describe, expect, it } from 'vitest';
import { emptyProgress, exportProgress, importProgress, loadProgress, saveProgress, type KV } from '../src/core/progress';

const fake = (): KV & { m: Map<string, string> } => {
  const m = new Map<string, string>();
  return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
};

describe('progress', () => {
  it('round-trips through storage', () => {
    const s = fake(), p = emptyProgress();
    p.streak.count = 3;
    expect(saveProgress(p, s)).toBe(true);
    expect(loadProgress(s).streak.count).toBe(3);
  });
  it('falls back to empty on corrupt data', () => {
    const s = fake(); s.setItem('pixel-drills:progress', '{nope');
    expect(loadProgress(s)).toEqual(emptyProgress());
  });
  it('export/import round-trips and rejects junk', () => {
    const r = importProgress(exportProgress(emptyProgress()));
    expect(r.ok).toBe(true);
    expect(importProgress('{"version":2}').ok).toBe(false);
  });
  it('survives a throwing store', () => {
    const bad: KV = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); } };
    expect(loadProgress(bad)).toEqual(emptyProgress());
    expect(saveProgress(emptyProgress(), bad)).toBe(false);
  });
});
