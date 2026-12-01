"""Helpers for inserting ```figure blocks into lesson Markdown (used when illustrating lessons)."""
def A(rows): return '[' + ', '.join('"' + r + '"' for r in rows) + ']'

def fig(items):
    """items: (renderer, params, caption, scale|None) tuples -> one ```figure block (several = side by side)."""
    out = ['```figure']
    for i, (r, pr, cap, sc) in enumerate(items):
        if i: out.append('---')
        out += [f'renderer: {r}', f'params: {pr}', f'caption: {cap}']
        if sc: out.append(f'scale: {sc}')
    out.append('```')
    return '\n'.join(out)

def after(s, anchor, block):
    """Insert `block` after the END OF THE PARAGRAPH (or list) that contains `anchor`, never in the middle of one."""
    i = s.index(anchor)  # raises if missing
    j = s.find('\n\n', i)
    if j < 0: j = len(s.rstrip('\n'))
    return s[:j] + '\n\n' + block + s[j:]
