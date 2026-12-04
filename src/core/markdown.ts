/**
 * Lesson Markdown, parsed without the `yaml` package so the browser bundle stays small.
 * Supported: front matter (flat `key: value` lines), `#`..`####` headings with `{#anchor}`, paragraphs,
 * `-`/`*` and `1.` lists, `>` quotes, fenced code, and ```demo blocks (see CLAUDE.md §7.4).
 * Inline Markdown (**bold**, *italic*, `code`) is left to `ui/inline-md.ts`. Pure; never produces HTML.
 */

export type Scalar = string | number | boolean;
export type DemoParams = Record<string, Scalar | Scalar[]>;

export type Block =
  | { kind: 'heading'; level: 1 | 2 | 3 | 4; text: string; anchor: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'list'; ordered: boolean; items: string[] }
  | { kind: 'quote'; text: string }
  | { kind: 'table'; head: string[]; rows: string[][] }
  | { kind: 'code'; lang: string; text: string }
  | { kind: 'demo'; widget: string; params: DemoParams }
  | { kind: 'figure'; items: FigureItem[] };

/** One picture in a ```figure block: a `renderers` registry id plus its params, with an optional caption and integer scale. */
export interface FigureItem { renderer: string; params: Record<string, unknown>; caption?: string; scale?: number }

export interface Lesson {
  meta: Record<string, string>;
  blocks: Block[];
}

const slug = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Flat front matter: `key: value` lines, optional quotes. Nested YAML is not supported (lessons don't need it). */
export function splitLessonFrontMatter(text: string): { meta: Record<string, string>; body: string } {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!m) return { meta: {}, body: text };
  const meta: Record<string, string> = {};
  for (const line of (m[1] ?? '').split(/\r?\n/)) {
    const kv = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (kv) meta[kv[1]!] = kv[2]!.replace(/^(["'])(.*)\1$/, '$2').trim();
  }
  return { meta, body: m[2] ?? '' };
}

function scalar(s: string): Scalar {
  const t = s.trim();
  if (t === 'true') return true;
  if (t === 'false') return false;
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
  return t.replace(/^(["'])(.*)\1$/, '$2');
}

/** Split on commas that are not inside [] or quotes. */
function splitTop(s: string): string[] {
  const out: string[] = [];
  let depth = 0, quote = '', cur = '';
  for (const ch of s) {
    if (quote) { if (ch === quote) quote = ''; cur += ch; continue; }
    if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
    if (ch === '[') depth++;
    if (ch === ']') depth--;
    if (ch === ',' && depth === 0) { out.push(cur); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur);
  return out;
}

/** `{ shape: sphere, dir: 7, tones: [a, b] }` -> object. Scalars and flat lists only. */
export function parseFlowMap(src: string): DemoParams {
  const inner = /^\s*\{([\s\S]*)\}\s*$/.exec(src)?.[1];
  if (inner === undefined) throw new Error(`expected { ... }, got: ${src}`);
  const out: DemoParams = {};
  for (const part of splitTop(inner)) {
    const kv = /^\s*([\w-]+)\s*:\s*([\s\S]*?)\s*$/.exec(part);
    if (!kv) throw new Error(`bad entry "${part.trim()}" in ${src}`);
    const v = kv[2]!;
    out[kv[1]!] = v.startsWith('[') && v.endsWith(']') ? splitTop(v.slice(1, -1)).map(scalar) : scalar(v);
  }
  return out;
}

/**
 * Loose JSON for figure params: `{ runs: [3, 3, 5], art: ["xx.", "x.."], pixels: [[0,0],[1,1]], steep: true, name: sphere }`.
 * Keys and words need no quotes; numbers, booleans, quoted strings, nested lists and maps are supported. Throws on bad input.
 */
export function parseLooseValue(src: string): unknown {
  let i = 0;
  const ws = (): void => { while (i < src.length && /\s/.test(src[i]!)) i++; };
  const value = (): unknown => {
    ws();
    const c = src[i];
    if (c === '[') {
      i++; const out: unknown[] = [];
      for (ws(); src[i] !== ']'; ws()) { if (i >= src.length) throw new Error(`unterminated [ in ${src}`); out.push(value()); ws(); if (src[i] === ',') i++; }
      i++; return out;
    }
    if (c === '{') {
      i++; const out: Record<string, unknown> = {};
      for (ws(); src[i] !== '}'; ws()) {
        if (i >= src.length) throw new Error(`unterminated { in ${src}`);
        const k = /^[\w-]+/.exec(src.slice(i))?.[0];
        if (!k) throw new Error(`bad key at "${src.slice(i, i + 12)}" in ${src}`);
        i += k.length; ws();
        if (src[i] !== ':') throw new Error(`expected ":" after ${k} in ${src}`);
        i++; out[k] = value(); ws(); if (src[i] === ',') i++;
      }
      i++; return out;
    }
    if (c === '"' || c === "'") {
      const end = src.indexOf(c, i + 1);
      if (end < 0) throw new Error(`unterminated string in ${src}`);
      const str = src.slice(i + 1, end); i = end + 1; return str;
    }
    const m = /^[^,\]\}\s]+/.exec(src.slice(i));
    if (!m) throw new Error(`unexpected "${src.slice(i, i + 8)}" in ${src}`);
    i += m[0].length;
    return scalar(m[0]);
  };
  const v = value(); ws();
  if (i < src.length) throw new Error(`trailing text "${src.slice(i, i + 12)}" in ${src}`);
  return v;
}

/** A ```figure block: `renderer:`, `params:`, optional `caption:` and `scale:`; several pictures are separated by a `---` line. */
function parseFigure(lines: string[]): Block {
  const groups: string[][] = [[]];
  for (const l of lines) { if (/^---\s*$/.test(l)) groups.push([]); else groups[groups.length - 1]!.push(l); }
  const items = groups.filter((g) => g.some((l) => l.trim())).map((g): FigureItem => {
    const get = (key: string): string | undefined => g.map((l) => new RegExp(`^${key}:\\s*(.*)$`).exec(l)?.[1]).find((x) => x !== undefined)?.trim();
    const renderer = get('renderer');
    if (!renderer) throw new Error('figure without "renderer:"');
    const params = parseLooseValue(get('params') ?? '{}');
    if (typeof params !== 'object' || params === null || Array.isArray(params)) throw new Error(`figure params must be { ... }: ${get('params')}`);
    const caption = get('caption'), scale = get('scale');
    return { renderer, params: params as Record<string, unknown>, ...(caption ? { caption } : {}), ...(scale ? { scale: Number(scale) } : {}) };
  });
  if (!items.length) throw new Error('empty figure block');
  return { kind: 'figure', items };
}

function parseDemo(lines: string[]): Block {
  let widget = '';
  let params: DemoParams = {};
  for (const line of lines) {
    const w = /^widget:\s*(\S+)\s*$/.exec(line);
    if (w) { widget = w[1]!; continue; }
    const p = /^params:\s*(\{.*)$/.exec(line);
    if (p) params = parseFlowMap(p[1]!.replace(/\s+#.*$/, ''));
  }
  if (!widget) throw new Error('demo block without "widget:"');
  return { kind: 'demo', widget, params };
}

export function parseLesson(text: string): Lesson {
  const { meta, body } = splitLessonFrontMatter(text);
  const lines = body.split(/\r?\n/);
  const blocks: Block[] = [];
  let i = 0;
  const startsBlock = (l: string): boolean => /^(#{1,4}\s|```|>\s?|[-*]\s|\d+\.\s|\|)/.test(l);
  while (i < lines.length) {
    const line = lines[i]!;
    if (!line.trim()) { i++; continue; }
    const fence = /^```(\w*)\s*$/.exec(line);
    if (fence) {
      const body: string[] = [];
      for (i++; i < lines.length && !/^```\s*$/.test(lines[i]!); i++) body.push(lines[i]!);
      i++; // closing fence
      blocks.push(fence[1] === 'demo' ? parseDemo(body) : fence[1] === 'figure' ? parseFigure(body) : { kind: 'code', lang: fence[1]!, text: body.join('\n') });
      continue;
    }
    const h = /^(#{1,4})\s+(.*?)\s*(?:\{#([\w-]+)\})?\s*$/.exec(line);
    if (h) {
      blocks.push({ kind: 'heading', level: h[1]!.length as 1 | 2 | 3 | 4, text: h[2]!, anchor: h[3] ?? slug(h[2]!) });
      i++; continue;
    }
    if (/^\|/.test(line)) { // a table: header row, a |---|---| separator row, then body rows
      const cells = (l: string): string[] => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
      const rows: string[] = [];
      for (; i < lines.length && /^\|/.test(lines[i]!); i++) rows.push(lines[i]!);
      if (rows.length < 2 || !/^\|?\s*:?-{2,}/.test(rows[1]!.replace(/^\|\s*/, '|'))) throw new Error(`table needs a header row and a |---| separator row: ${rows[0]}`);
      const head = cells(rows[0]!);
      blocks.push({ kind: 'table', head, rows: rows.slice(2).map((r) => { const c = cells(r); while (c.length < head.length) c.push(''); return c.slice(0, head.length); }) });
      continue;
    }
    if (/^>\s?/.test(line)) {
      const q: string[] = [];
      for (; i < lines.length && /^>\s?/.test(lines[i]!); i++) q.push(lines[i]!.replace(/^>\s?/, ''));
      blocks.push({ kind: 'quote', text: q.join(' ') });
      continue;
    }
    const li = /^([-*]|\d+\.)\s+(.*)$/.exec(line);
    if (li) {
      const ordered = /\d/.test(li[1]!);
      const items: string[] = [];
      for (; i < lines.length; i++) {
        const m = /^([-*]|\d+\.)\s+(.*)$/.exec(lines[i]!);
        if (m && /\d/.test(m[1]!) === ordered) items.push(m[2]!);
        else if (/^\s+\S/.test(lines[i]!) && items.length) items[items.length - 1] += ' ' + lines[i]!.trim(); // continuation
        else break;
      }
      blocks.push({ kind: 'list', ordered, items });
      continue;
    }
    const para: string[] = [];
    for (; i < lines.length && lines[i]!.trim() && !(para.length && startsBlock(lines[i]!)); i++) para.push(lines[i]!.trim());
    blocks.push({ kind: 'paragraph', text: para.join(' ') });
  }
  return { meta, blocks };
}
