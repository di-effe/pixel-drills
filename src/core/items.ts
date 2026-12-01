/**
 * Authored item -> concrete QuestionInstance. Pure (no DOM, no fs), shared by the app and the tests.
 * One authored item becomes many questions: a random prompt variant, random slot values, shuffled options.
 * New item types plug in through EXPANDERS (one entry each); content refers to them by `type`.
 */
import type { Item } from './schemas';
import type { Rng } from './rng';
import type { QuestionInstance } from './types';

export interface ExpandContext {
  source: string; // e.g. "core" or "practice"
  seed: number;
  file?: string;
}

/** Every combination of slot values as a lookup key: values joined with "|" in slot declaration order. */
export function slotKeys(slots: Record<string, string[]> | undefined): string[] {
  let keys: string[] = [''];
  for (const values of Object.values(slots ?? {})) {
    keys = keys.flatMap((k) => values.map((v) => (k === '' ? v : `${k}|${v}`)));
  }
  return keys;
}

type Subst = (text: string) => string;
interface Expanded { payload: unknown; answer: unknown }
type Expander = (item: Item, subst: Subst, slotKey: string, rng: Rng) => Expanded;

/** mcq: pick one, or several when more than one option is correct. Answer = option id, or a sorted id array. */
const mcq: Expander = (item, subst, slotKey, rng) => {
  const options = item.options ?? [];
  let correct: string[];
  if (item.answers) {
    const a = item.answers[slotKey];
    if (a === undefined) throw new Error(`item "${item.id}": no answers entry for "${slotKey}"`);
    correct = (Array.isArray(a) ? a : [a]).map(String);
  } else {
    correct = options.filter((o) => o.correct).map((o) => o.id);
  }
  const multi = correct.length > 1;
  const figure = item.figure && {
    renderer: item.figure.renderer,
    params: Object.fromEntries(Object.entries(item.figure.params).map(([k, v]) => [k, typeof v === 'string' ? subst(v) : v])),
  };
  return {
    payload: { options: rng.shuffle(options).map((o) => ({ id: o.id, text: subst(o.text ?? '') })), multi, ...(figure ? { figure } : {}) },
    answer: multi ? [...correct].sort() : correct[0],
  };
};

/**
 * pair-match: match each left term to its right text. Both columns are shuffled. Payload `{ left, right }`
 * (ids = pair ids); answer = the right-column ids in the order of the shuffled left column.
 */
const pairMatch: Expander = (item, subst, _slotKey, rng) => {
  const pairs = item.pairs ?? [];
  const left = rng.shuffle(pairs);
  return {
    payload: {
      left: left.map((x) => ({ id: x.id, text: subst(x.left) })),
      right: rng.shuffle(pairs).map((x) => ({ id: x.id, text: subst(x.right) })),
    },
    answer: left.map((x) => x.id),
  };
};

export const EXPANDERS: Record<string, Expander> = { mcq, 'pair-match': pairMatch };

export function expandItem(item: Item, rng: Rng, ctx: ExpandContext): QuestionInstance {
  const expand = EXPANDERS[item.type];
  if (!expand) throw new Error(`item "${item.id}": no expander for type "${item.type}"`);

  const prompts = [item.prompt, ...(item.variants ?? []).map((v) => v.prompt)];
  const variant = rng.int(0, prompts.length - 1);
  const slotValues: Record<string, string> = {};
  for (const [name, values] of Object.entries(item.slots ?? {})) slotValues[name] = rng.pick(values);
  const subst: Subst = (t) => t.replace(/\{(\w+)\}/g, (m, k: string) => slotValues[k] ?? m);
  const slotKey = Object.values(slotValues).join('|');

  const { payload, answer } = expand(item, subst, slotKey, rng);
  const perOption = item.explain.perOption
    ? Object.fromEntries(Object.entries(item.explain.perOption).map(([k, v]) => [k, subst(v)]))
    : undefined;
  return {
    id: `${ctx.source}:${item.id}:${ctx.seed}`,
    skill: item.skills,
    type: item.type,
    difficulty: item.difficulty,
    prompt: subst(prompts[variant]!),
    payload,
    answer,
    hint: item.hint ? subst(item.hint) : undefined,
    explain: { correct: subst(item.explain.correct), perOption, lessonRef: item.explain.lessonRef },
    provenance: { seed: ctx.seed, itemFile: ctx.file, params: { itemId: item.id, variant, slots: slotValues } },
  };
}
