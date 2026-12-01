import type { Exercise } from '../core/schemas';
import { summarise, type CheckOutcome } from './run';

export interface PacketInput {
  exercise: Exercise;
  outcomes: CheckOutcome[];
  /** One entry per rubric line: true = yes, false = no, undefined = not answered. */
  rubric: (boolean | undefined)[];
  imageFile?: string;
  now?: Date;
}

/** Markdown block the learner pastes into a chat with Claude, together with the PNG (CLAUDE.md §4.5 step 5). */
export function reviewPacket({ exercise: ex, outcomes, rubric, imageFile, now = new Date() }: PacketInput): string {
  const sum = summarise(outcomes);
  const mark = (v: boolean | undefined) => (v === undefined ? '?' : v ? 'yes' : 'no');
  const lines = [
    `# Pixel Drills review request: ${ex.title}`,
    '',
    `Exercise: \`${ex.id}\` · canvas ${ex.canvas.w}×${ex.canvas.h} · ${now.toISOString().slice(0, 10)}`,
    imageFile ? `Attached image: ${imageFile} (exported at 1×)` : 'Attached image: (attach the PNG)',
    '',
    '## Brief',
    ex.brief.trim(),
    '',
    `## Automatic checks (${sum.passed}/${sum.total} passed${sum.skipped ? `, ${sum.skipped} skipped` : ''})`,
    ...outcomes.map((o) => `- [${o.result.pass ? 'x' : ' '}] \`${o.grader}\`: ${o.result.messages.join(' ')}`),
    '',
    '## Self-review',
    ...(ex.rubric.length ? ex.rubric.map((r, i) => `- ${r}: **${mark(rubric[i])}**`) : ['- (no rubric for this exercise)']),
    '',
    '## What I would like from you',
    (ex.reviewPrompt ?? 'Critique this drawing as a pixel art teacher.').trim(),
    'Name the principle behind each point, and give two concrete things to fix first.',
  ];
  return lines.join('\n');
}
