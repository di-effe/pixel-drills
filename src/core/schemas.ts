import { z } from 'zod';
import { slotKeys } from './items';

const id = z.string().regex(/^[a-z0-9][a-z0-9.\-]*$/, 'lowercase letters, digits, "-" and "."');
const difficulty = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]);

export const ExplainSchema = z.object({
  correct: z.string().min(1),
  perOption: z.record(z.string(), z.string()).optional(),
  lessonRef: z.string().optional(),
});

export const OptionSchema = z.object({
  id: z.string(),
  text: z.string().optional(),
  image: z.string().optional(),
  correct: z.boolean().optional(),
});

export const ItemSchema = z
  .object({
    id,
    type: z.string(),
    skills: z.array(z.string()).min(1),
    difficulty,
    prompt: z.string().min(1),
    options: z.array(OptionSchema).optional(),
    /** `pair-match` items: each pair has an id (keys `explain.perOption`), a left term and its matching right text. */
    pairs: z.array(z.object({ id: z.string(), left: z.string(), right: z.string() })).optional(),
    slots: z.record(z.string(), z.array(z.string())).optional(),
    answers: z.record(z.string(), z.unknown()).optional(),
    explain: ExplainSchema,
    hint: z.string().optional(),
    /** Optional reference image shown above the options: a `renderers` id plus params (string params may use {slot} values). */
    figure: z.object({ renderer: z.string(), params: z.record(z.string(), z.unknown()).default({}) }).optional(),
    variants: z.array(z.object({ prompt: z.string() })).optional(),
    source: z.string().optional(),
    author: z.string().optional(),
  })
  .superRefine((item, ctx) => {
    if (item.type === 'pair-match') {
      const pairs = item.pairs ?? [];
      if (pairs.length < 2 || pairs.length > 6) ctx.addIssue({ code: 'custom', message: 'pair-match item needs 2 to 6 pairs' });
      if (new Set(pairs.map((x) => x.id)).size !== pairs.length) ctx.addIssue({ code: 'custom', message: 'pair-match pair ids must be unique' });
      if (new Set(pairs.map((x) => x.right)).size !== pairs.length) ctx.addIssue({ code: 'custom', message: 'pair-match right texts must be unique' });
      return;
    }
    if (item.type !== 'mcq') return;
    const ids = new Set(item.options?.map((o) => o.id));
    if ((item.options?.length ?? 0) < 2) ctx.addIssue({ code: 'custom', message: 'mcq item needs at least 2 options' });
    if (ids.size !== (item.options?.length ?? 0)) ctx.addIssue({ code: 'custom', message: 'mcq option ids must be unique' });
    if (!item.answers) {
      const n = item.options?.filter((o) => o.correct).length ?? 0;
      if (n < 1) ctx.addIssue({ code: 'custom', message: 'mcq item needs at least one correct option (or an answers table)' });
      return;
    }
    // Slotted item: every combination of slot values needs an answers entry naming real option ids.
    for (const key of slotKeys(item.slots)) {
      const a = item.answers[key];
      const list = a === undefined ? [] : (Array.isArray(a) ? a : [a]).map(String);
      if (list.length === 0) ctx.addIssue({ code: 'custom', message: `answers has no entry for "${key}"` });
      for (const id of list) if (!ids.has(id)) ctx.addIssue({ code: 'custom', message: `answers["${key}"] names unknown option "${id}"` });
    }
  });
export type Item = z.infer<typeof ItemSchema>;
export const ItemFileSchema = z.array(ItemSchema);

export const ModuleSchema = z.object({
  id,
  title: z.string(),
  order: z.number().int().nonnegative(),
  skills: z.array(z.object({ id: z.string(), title: z.string(), lesson: z.string().optional() })),
  lessons: z.array(z.string()).default([]),
  generators: z
    .array(
      z.object({
        id: z.string(),
        skills: z.array(z.string()),
        difficulty: z.record(z.string(), z.record(z.string(), z.unknown())).optional(),
      }),
    )
    .default([]),
  boss: z
    .object({
      items: z.number().int(),
      minScore: z.number().min(0).max(1),
      timeLimitSec: z.number().int().optional(),
      exercise: z.string().optional(),
    })
    .optional(),
});
export type ModuleDef = z.infer<typeof ModuleSchema>;

export const ExerciseSchema = z.object({
  id,
  title: z.string(),
  /** Optional rank inside the module (1 = start here). Home suggests the lowest-ranked non-boss exercise. */
  order: z.number().int().positive().optional(),
  skills: z.array(z.string()).min(1),
  canvas: z.object({ w: z.number().int().positive(), h: z.number().int().positive() }),
  palette: z.string().optional(),
  brief: z.string(),
  reference: z.string().optional(),
  autoChecks: z.array(z.object({ grader: z.string() }).passthrough()).default([]),
  rubric: z.array(z.string()).default([]),
  reviewPrompt: z.string().optional(),
});
export type Exercise = z.infer<typeof ExerciseSchema>;

export const PaletteSchema = z.object({
  name: z.string(),
  colours: z.array(z.string().regex(/^#[0-9a-fA-F]{6}$/)).min(1),
  source: z.string(),
  author: z.string().optional(),
  licence: z.string(),
});
export type Palette = z.infer<typeof PaletteSchema>;

export const LessonFrontMatterSchema = z.object({
  id,
  title: z.string(),
  author: z.string().optional(),
  source: z.string().optional(),
});
