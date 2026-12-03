import { z } from 'zod';

export const ProgressSchema = z.object({
  version: z.literal(1),
  skills: z.record(z.string(), z.object({
    mastery: z.number().min(0).max(1),
    answers: z.number().int().nonnegative(),
    sessions: z.array(z.string()), // ISO dates of sessions that touched this skill
    difficulty: z.number().int().min(1).max(5),
    box: z.number().int().min(0),
    run: z.number().int().min(0).default(0), // consecutive clean-correct answers, for adaptive difficulty
    due: z.string().optional(),
  })),
  seen: z.record(z.string(), z.string()), // question instance id → ISO time last shown (30-day anti-repeat)
  streak: z.object({ count: z.number().int(), lastDay: z.string().optional() }),
  /** Lessons whose end was reached: `<moduleId>/<lesson path>` -> ISO time. Absent in older exports. */
  read: z.record(z.string(), z.string()).default({}),
  /** Module boss checks: best score (0..1) and when it was first passed. Absent in older exports. */
  bosses: z.record(z.string(), z.object({ best: z.number().min(0).max(1), passedAt: z.string().optional() })).default({}),
  /**
   * Questions answered wrong on the first try, newest first (at most 50). Each holds just what is needed to rebuild the
   * exact question: its source (`gen:<id>` or `item:<id>`), seed and difficulty. Absent in older exports.
   */
  misses: z.array(z.object({
    sourceId: z.string(),
    seed: z.number().int(),
    difficulty: z.number().int().min(1).max(5),
    skills: z.array(z.string()),
    at: z.string(),
    context: z.enum(['session', 'boss', 'practice', 'lesson']),
    count: z.number().int().min(1),
  })).default([]),
  settings: z.object({
    defaultZoom: z.enum(['1x', 'large']),
    theme: z.enum(['auto', 'dark', 'light']),
    /** Accessibility: text size. Absent in older exports. */
    textSize: z.enum(['normal', 'large', 'xlarge']).default('normal'),
    debug: z.boolean(),
  }),
});
export type Progress = z.infer<typeof ProgressSchema>;

export const emptyProgress = (): Progress => ({
  version: 1,
  skills: {},
  seen: {},
  streak: { count: 0 },
  bosses: {},
  read: {},
  misses: [],
  settings: { defaultZoom: 'large', theme: 'auto', textSize: 'normal', debug: false },
});

const KEY = 'pixel-drills:progress';

/** Minimal storage surface so tests can pass a fake. */
export interface KV { getItem(k: string): string | null; setItem(k: string, v: string): void }

export function loadProgress(store: KV | undefined = safeStorage()): Progress {
  try {
    const raw = store?.getItem(KEY);
    if (!raw) return emptyProgress();
    const r = ProgressSchema.safeParse(JSON.parse(raw));
    return r.success ? r.data : emptyProgress();
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(p: Progress, store: KV | undefined = safeStorage()): boolean {
  try {
    store?.setItem(KEY, JSON.stringify(p));
    return !!store;
  } catch {
    return false; // storage full or blocked; Export JSON is the safety net
  }
}

export const exportProgress = (p: Progress): string => JSON.stringify(p, null, 2);

export function importProgress(json: string): { ok: true; progress: Progress } | { ok: false; error: string } {
  try {
    const r = ProgressSchema.safeParse(JSON.parse(json));
    return r.success ? { ok: true, progress: r.data } : { ok: false, error: r.error.issues[0]?.message ?? 'invalid' };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

function safeStorage(): KV | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage;
  } catch {
    return undefined;
  }
}
