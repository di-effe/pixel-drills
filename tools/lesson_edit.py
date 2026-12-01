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

def hsv(h, s, v):
    """HSV (degrees, 0..1, 0..1) -> '#rrggbb'."""
    h = h % 360; c = v * s; x = c * (1 - abs((h / 60) % 2 - 1)); m = v - c
    r, g, b = [(c, x, 0), (x, c, 0), (0, c, x), (0, x, c), (x, 0, c), (c, 0, x)][int(h // 60)]
    return '#%02x%02x%02x' % tuple(round((t + m) * 255) for t in (r, g, b))

def chips(cols, cw=14, ch=16):
    """params for the colour-chips renderer."""
    return '{ colours: [%s], chipW: %d, chipH: %d, gap: 2, bg: "#2a2f45" }' % (', '.join('"%s"' % c for c in cols), cw, ch)
