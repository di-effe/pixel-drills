/**
 * Attempts (CLAUDE.md §4.5 step 6): every submitted PNG with its results, kept in IndexedDB so learners get a
 * portfolio. The pure part (JSON export/import) is tested; the IndexedDB wrapper is browser-only.
 */
export interface Attempt {
  id: string;
  exerciseId: string;
  /** ISO time. */
  at: string;
  /** PNG as a data URL, so it survives JSON export. */
  png: string;
  passed: number;
  total: number;
  rubric: (boolean | undefined)[];
  /** Claude's (or anyone's) feedback, pasted back by the learner. */
  feedback: string;
}

export const newAttemptId = (at: Date): string => `${at.toISOString()}-${Math.random().toString(36).slice(2, 8)}`;

export const attemptsToJson = (list: Attempt[]): string => JSON.stringify({ version: 1, attempts: list }, null, 2);

export function attemptsFromJson(json: string): { ok: true; attempts: Attempt[] } | { ok: false; error: string } {
  try {
    const o = JSON.parse(json) as { version?: number; attempts?: unknown };
    if (o.version !== 1 || !Array.isArray(o.attempts)) return { ok: false, error: 'not a Pixel Drills portfolio export' };
    const good = o.attempts.filter((a): a is Attempt => {
      const x = a as Partial<Attempt>;
      return typeof x.id === 'string' && typeof x.exerciseId === 'string' && typeof x.at === 'string'
        && typeof x.png === 'string' && x.png.startsWith('data:image/png') && Array.isArray(x.rubric)
        && typeof x.passed === 'number' && typeof x.total === 'number';
    }).map((a) => ({ ...a, feedback: typeof a.feedback === 'string' ? a.feedback : '' }));
    return { ok: true, attempts: good };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

const DB = 'pixel-drills';
const STORE = 'attempts';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' }).createIndex('exerciseId', 'exerciseId');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const req = run(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => { db.close(); resolve(req.result); };
    req.onerror = () => { db.close(); reject(req.error); };
  });
}

export const attemptStore = {
  put: (a: Attempt): Promise<unknown> => tx('readwrite', (s) => s.put(a)),
  all: async (): Promise<Attempt[]> => ((await tx<Attempt[]>('readonly', (s) => s.getAll())).sort((a, b) => b.at.localeCompare(a.at))),
  forExercise: async (id: string): Promise<Attempt[]> => (await attemptStore.all()).filter((a) => a.exerciseId === id),
  remove: (id: string): Promise<unknown> => tx('readwrite', (s) => s.delete(id)),
};
