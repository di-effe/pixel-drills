import type { BundledLesson } from '../core/content-bundle';
import { parseLesson, type Block } from '../core/markdown';
import type { Progress } from '../core/progress';

/** Pure helpers for the Lessons page and the lesson footer: order, reading time, teaser, read state. */

export interface LessonEntry {
  /** `<moduleId>/<path>`, the id used in routes and in `Progress.read`. */
  ref: string;
  moduleId: string;
  moduleTitle: string;
  title: string;
  minutes: number;
  teaser: string;
}

const WORDS_PER_MINUTE = 200;
const plain = (s: string): string => s.replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();

/** Whole minutes to read the text blocks (headings, paragraphs, lists, quotes), at least 1. */
export function readingMinutes(blocks: Block[]): number {
  let words = 0;
  for (const b of blocks) {
    const text = b.kind === 'table' ? [...b.head, ...b.rows.flat()].join(' ') : b.kind === 'list' ? b.items.join(' ') : b.kind === 'heading' || b.kind === 'paragraph' || b.kind === 'quote' ? b.text : '';
    words += plain(text).split(' ').filter(Boolean).length;
  }
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}

/** The first paragraph as plain text, cut at a word boundary with an ellipsis when it is longer than `max`. */
export function teaser(blocks: Block[], max = 130): string {
  const first = blocks.find((b): b is Extract<Block, { kind: 'paragraph' }> => b.kind === 'paragraph');
  if (!first) return '';
  const text = plain(first.text);
  if (text.length <= max) return text;
  const cut = text.slice(0, max).replace(/\s+\S*$/, '');
  return `${cut}…`;
}

/** Every lesson in course order (modules by `order`, lessons in the order `module.yaml` lists them). */
export function lessonIndex(
  modules: { def: { id: string; title: string; order: number; lessons: string[] } }[],
  lessons: BundledLesson[],
): LessonEntry[] {
  return [...modules].sort((a, b) => a.def.order - b.def.order).flatMap((m) => m.def.lessons.flatMap((path) => {
    const found = lessons.find((l) => l.moduleId === m.def.id && l.path === path);
    if (!found) return [];
    const parsed = parseLesson(found.raw);
    return [{ ref: `${m.def.id}/${path}`, moduleId: m.def.id, moduleTitle: m.def.title, title: parsed.meta.title ?? path, minutes: readingMinutes(parsed.blocks), teaser: teaser(parsed.blocks) }];
  }));
}

export const isRead = (p: Pick<Progress, 'read'>, ref: string): boolean => ref in p.read;
export const readCount = (p: Pick<Progress, 'read'>, index: LessonEntry[]): number => index.filter((e) => isRead(p, e.ref)).length;

/** The first unread lesson after `after` (or from the start), wrapping round; undefined when everything is read. */
export function nextUnread(index: LessonEntry[], p: Pick<Progress, 'read'>, after?: string): LessonEntry | undefined {
  const start = after ? index.findIndex((e) => e.ref === after) + 1 : 0;
  for (let i = 0; i < index.length; i++) {
    const e = index[(start + i) % index.length]!;
    if (!isRead(p, e.ref) && e.ref !== after) return e;
  }
  return undefined;
}

export function neighbours(index: LessonEntry[], ref: string): { prev?: LessonEntry; next?: LessonEntry } {
  const i = index.findIndex((e) => e.ref === ref);
  return i < 0 ? {} : { prev: index[i - 1], next: index[i + 1] };
}

/** Immutable: progress with the lesson marked read now (keeps the first time if it was already read). */
export function withRead(p: Progress, ref: string, now: Date): Progress {
  return ref in p.read ? p : { ...p, read: { ...p.read, [ref]: now.toISOString() } };
}
