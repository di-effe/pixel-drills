import { graders, type QuestionTypeDef } from '../core/registry';
import type { QuestionInstance } from '../core/types';
import '../graders';
import { mountEditor, type EditorPayload, type EditReport } from '../ui/mini-editor';
import { toImage } from '../ui/mini-editor-model';

/**
 * `draw-to-spec`: draw something from a written spec on an empty grid in the mini editor, judged by the graders.
 * (Drawing in Aseprite and dropping a PNG is the exercise flow, `#/exercises`; this is the quick in-app version.)
 * payload = EditorPayload (cells all 0)   answer = { checks: [{ grader, ...spec }], minPixels?, solution? }
 * Wrong results are explained by mark kind via `explain.perOption` (`jaggy`, `double`, `orphan`, `other`, `empty`).
 */
export interface DrawToSpecAnswer { checks: ({ grader: string } & Record<string, unknown>)[]; minPixels?: number; solution?: number[] }

/** Pure: run the answer's checks on the drawn grid. An empty grid is `empty`, whatever else the graders say. */
export function gradeDrawing(q: Pick<QuestionInstance, 'payload' | 'answer'>, cells: readonly number[]): EditReport {
  const p = q.payload as EditorPayload, a = q.answer as DrawToSpecAnswer;
  const drawn = cells.filter((c) => c > 0).length;
  const need = a.minPixels ?? 1;
  if (drawn < need) {
    return { pass: false, marks: [], kinds: ['empty'], messages: [drawn === 0 ? 'Nothing is drawn yet.' : `Too little drawn: ${drawn} pixels, at least ${need} expected.`] };
  }
  const img = toImage({ w: p.w, h: p.h, palette: p.palette, cells: [...cells] });
  const messages: string[] = [], kinds = new Set<string>();
  let marks: EditReport['marks'] = [];
  let pass = true;
  for (const { grader, ...spec } of a.checks) {
    const r = graders.get(grader)(img, spec);
    if (r.pass) continue;
    pass = false; messages.push(...r.messages); marks = marks.concat(r.marks ?? []);
    for (const m of r.marks ?? []) kinds.add(m.kind);
    if (!r.marks?.length) kinds.add('other');
  }
  return { pass, messages, marks, kinds: [...kinds] };
}

export const drawToSpec: QuestionTypeDef = {
  id: 'draw-to-spec',
  check: (q, chosen) => Array.isArray(chosen) && chosen.length === (q.payload as EditorPayload).cells.length && gradeDrawing(q, chosen as number[]).pass,
  choiceKeys: (q, chosen) => gradeDrawing(q, chosen as number[]).kinds,
  mount: (host, q, ui) => mountEditor(host, q, ui, (cells) => gradeDrawing(q, cells)),
};
