import { graders, type GradeResult, type QuestionTypeDef } from '../core/registry';
import type { QuestionInstance } from '../core/types';
import '../graders';
import { mountEditor, type EditorPayload, type EditReport } from '../ui/mini-editor';
import { toImage } from '../ui/mini-editor-model';

/**
 * `fix-pixels`: a mini pixel editor on a small grid with a fixed palette. The learner repairs a drawing; the
 * result is judged by the same graders the PNG exercises use, so "fixed" means what the lessons say it means.
 *
 * payload = { w, h, bg, palette: hex[], cells: number[] }   cells: 0 empty, k = palette[k-1]
 * answer  = { checks: [{ grader, ...spec }], minPixels? }    every check must pass; `minPixels` stops "fixing" by
 *           deleting the drawing. The answer submitted is the edited cells (number[]).
 * Wrong results are explained via `explain.perOption[<kind>]` where kind = the mark kinds the graders report
 * (`jaggy`, `double`, `orphan`, `other`) plus `empty` (too few pixels) and `unchanged`.
 */
export type FixPixelsPayload = EditorPayload;
export interface FixPixelsAnswer {
  checks: ({ grader: string } & Record<string, unknown>)[];
  minPixels?: number;
  /** One known-good repair (cells), so a drill is provably solvable. Not shown to the learner. */
  solution?: number[];
}
export type FixReport = EditReport;

/** Pure: run the answer's checks on an edited grid. */
export function gradeEdit(q: Pick<QuestionInstance, 'payload' | 'answer'>, cells: readonly number[]): FixReport {
  const p = q.payload as FixPixelsPayload, a = q.answer as FixPixelsAnswer;
  const img = toImage({ w: p.w, h: p.h, palette: p.palette, cells: [...cells] });
  const messages: string[] = [], kinds = new Set<string>();
  let marks: FixReport['marks'] = [];
  let pass = true;
  const drawn = cells.filter((c) => c > 0).length;
  if (a.minPixels !== undefined && drawn < a.minPixels) {
    pass = false; kinds.add('empty');
    messages.push(`Too little is left: ${drawn} pixels, at least ${a.minPixels} expected. Repair the drawing, don't delete it.`);
  } else {
    for (const { grader, ...spec } of a.checks) {
      const r = graders.get(grader)(img, spec);
      if (!r.pass) { pass = false; messages.push(...r.messages); marks = marks.concat(r.marks ?? []); for (const m of r.marks ?? []) kinds.add(m.kind); if (!r.marks?.length) kinds.add('other'); }
    }
  }
  // Untouched drawing: the useful feedback is "find the flaw", whatever the graders also say. Marks stay, so reveal circles it.
  if (cells.every((c, i) => c === p.cells[i])) return { pass: false, messages: ['Nothing was changed. The drawing has a flaw to repair.', ...messages], marks, kinds: ['unchanged'] };
  return { pass, messages, marks, kinds: [...kinds] };
}

export const fixPixels: QuestionTypeDef = {
  id: 'fix-pixels',
  check: (q, chosen) => Array.isArray(chosen) && chosen.length === (q.payload as FixPixelsPayload).cells.length && gradeEdit(q, chosen as number[]).pass,
  choiceKeys: (q, chosen) => gradeEdit(q, chosen as number[]).kinds,
  mount: (host, q, ui) => mountEditor(host, q, ui, (cells) => gradeEdit(q, cells)),
};
