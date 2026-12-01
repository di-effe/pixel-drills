import { tokenizeInline } from './inline-md';

export type Child = Node | string | null | undefined | false;

/** Tiny element builder. `class`, `on<event>` handlers and plain attributes; children are nodes or text. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Record<string, string | number | boolean | EventListener | null | undefined> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = String(v);
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2).toLowerCase(), v);
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children) if (c) e.append(c);
  return e;
}

/** Inline Markdown to DOM nodes (text nodes, <strong>, <em>, <code>). */
export function inline(src: string): Node[] {
  return tokenizeInline(src).map((t) =>
    t.kind === 'text' ? document.createTextNode(t.text)
      : el(t.kind === 'strong' ? 'strong' : t.kind === 'em' ? 'em' : 'code', {}, t.text));
}
