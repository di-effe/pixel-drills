import { describe, expect, it } from 'vitest';
import { bundledLessons, bundledModules } from '../src/core/content-bundle';
import { parseLesson } from '../src/core/markdown';
import { emptyProgress } from '../src/core/progress';
import { isRead, lessonIndex, neighbours, nextUnread, readCount, readingMinutes, teaser, withRead } from '../src/ui/lessons-model';

const blocks = (md: string) => parseLesson(md).blocks;
const words = (n: number): string => Array.from({ length: n }, (_, i) => `w${i}`).join(' ');

describe('readingMinutes / teaser', () => {
  it('rounds up at 200 words a minute, at least one minute, ignores demos and code', () => {
    expect(readingMinutes(blocks('Short.'))).toBe(1);
    expect(readingMinutes(blocks(words(200)))).toBe(1);
    expect(readingMinutes(blocks(words(201)))).toBe(2);
    expect(readingMinutes(blocks(`${words(100)}\n\n\`\`\`demo\nwidget: x\nparams: {}\n\`\`\`\n\n\`\`\`\n${words(500)}\n\`\`\``))).toBe(1);
  });
  it('teaser is the first paragraph as plain text, cut at a word with an ellipsis', () => {
    expect(teaser(blocks('## Heading\nA **bold** and `code` start.\n\nSecond.'))).toBe('A bold and code start.');
    const t = teaser(blocks(words(100)), 40);
    expect(t.endsWith('…')).toBe(true);
    expect(t.length).toBeLessThanOrEqual(41);
    expect(t).not.toMatch(/\s…$/);
    expect(teaser(blocks('## Only a heading'))).toBe('');
  });
});

describe('lessonIndex on the real content', () => {
  const index = lessonIndex(bundledModules(), bundledLessons());
  it('lists every lesson of every module once, in course order, with title, minutes and teaser', () => {
    expect(index.length).toBe(bundledModules().reduce((n, m) => n + m.def.lessons.length, 0));
    expect(new Set(index.map((e) => e.ref)).size).toBe(index.length);
    expect(index[0]!.moduleId).toBe('m00-setup');
    for (const e of index) { expect(e.title).toBeTruthy(); expect(e.minutes).toBeGreaterThanOrEqual(1); expect(e.teaser.length).toBeGreaterThan(20); }
  });
  it('tracks read state, next unread (wrapping) and neighbours', () => {
    let p = emptyProgress();
    expect(readCount(p, index)).toBe(0);
    expect(nextUnread(index, p)?.ref).toBe(index[0]!.ref);
    p = withRead(p, index[0]!.ref, new Date('2026-12-01T10:00:00Z'));
    expect(isRead(p, index[0]!.ref)).toBe(true);
    expect(nextUnread(index, p)?.ref).toBe(index[1]!.ref);
    expect(nextUnread(index, p, index[1]!.ref)?.ref).toBe(index[2]!.ref);
    // reading the same lesson again keeps the first time and returns the same object
    expect(withRead(p, index[0]!.ref, new Date('2027-01-01T00:00:00Z'))).toBe(p);
    // everything read -> undefined; only the last unread -> wraps to it from the end
    const all = index.reduce((acc, e) => withRead(acc, e.ref, new Date()), emptyProgress());
    expect(nextUnread(index, all)).toBeUndefined();
    const almost = { ...all, read: Object.fromEntries(Object.entries(all.read).filter(([k]) => k !== index[0]!.ref)) };
    expect(nextUnread(index, almost, index.at(-1)!.ref)?.ref).toBe(index[0]!.ref);
    expect(neighbours(index, index[0]!.ref)).toEqual({ prev: undefined, next: index[1] });
    expect(neighbours(index, index.at(-1)!.ref).next).toBeUndefined();
    expect(neighbours(index, 'nope')).toEqual({});
  });
});
