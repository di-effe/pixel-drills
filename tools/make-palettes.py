#!/usr/bin/env python3
"""Generate the original Pixel Drills palettes (content/palettes/drills-<style>-<size>.yaml).

Nothing here is copied from any other palette: every colour is computed from the rules below
(ramps of even OKLab lightness, hue shifting toward blue in shadows and toward yellow in lights).
Run:  python3 tools/make-palettes.py        (rewrites the generated files; checks every rule)
"""
import math
import pathlib

OUT = pathlib.Path(__file__).resolve().parent.parent / 'content' / 'palettes'

# --- OKLCH -> sRGB hex, reducing chroma until the colour fits the sRGB gamut
def _srgb(x: float) -> float:
    return 12.92 * x if x <= 0.0031308 else 1.055 * x ** (1 / 2.4) - 0.055

def _linear_rgb(L: float, C: float, h: float):
    a, b = C * math.cos(math.radians(h)), C * math.sin(math.radians(h))
    l_, m_, s_ = L + 0.3963377774 * a + 0.2158037573 * b, L - 0.1055613458 * a - 0.0638541728 * b, L - 0.0894841775 * a - 1.2914855480 * b
    l, m, s = l_ ** 3, m_ ** 3, s_ ** 3
    return (4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
            -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
            -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)

def oklch_hex(L: float, C: float, h: float) -> str:
    while True:
        rgb = _linear_rgb(L, C, h)
        if all(-1e-4 <= v <= 1 + 1e-4 for v in rgb) or C < 1e-4:
            return '#' + ''.join('%02x' % round(min(1, max(0, _srgb(max(0, v)))) * 255) for v in rgb)
        C *= 0.97

def lightness(hexc: str) -> float:
    r, g, b = [int(hexc[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = f(r), f(g), f(b)
    l, m, s = [(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)]
    l, m, s = l ** (1 / 3), m ** (1 / 3), s ** (1 / 3)
    return 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s

def toward(h: float, target: float, amount: float) -> float:
    """Move hue h toward `target` along the shorter way round, by at most `amount` degrees and never more than
    halfway there (so two neighbouring ramps never end up on the same hue)."""
    d = (target - h + 180) % 360 - 180
    cap = min(amount, abs(d) / 2)
    return (h + math.copysign(cap, d)) % 360

# --- styles: lightness range, peak chroma, neutral chroma, hue-shift degrees
STYLES = {
    'vivid': dict(title='Vivid', lo=0.30, hi=0.93, chroma=0.19, neutral=0.015, shift=22, blurb='saturated, bold, readable: good for action games'),
    'soft': dict(title='Soft', lo=0.48, hi=0.96, chroma=0.075, neutral=0.010, shift=14, blurb='pastel, low chroma, high lightness: calm or cosy games'),
    'muted': dict(title='Muted', lo=0.26, hi=0.88, chroma=0.085, neutral=0.012, shift=18, blurb='earthy and dusty: fantasy, survival, retro looks'),
    'night': dict(title='Night', lo=0.16, hi=0.76, chroma=0.11, neutral=0.020, shift=26, blurb='dark and cool: dungeons, horror, night scenes'),
}
# size -> (neutral steps, hues, steps per hue ramp)
LAYOUT = {
    8: (2, [30, 250], 3),
    16: (4, [25, 140, 250], 4),
    32: (4, [20, 65, 105, 150, 200, 250, 320], 4),
    64: (4, [15, 45, 75, 110, 145, 180, 215, 250, 290, 330], 6),
}

def ramp(style: dict, hue: float, steps: int):
    out = []
    for i in range(steps):
        t = i / (steps - 1)
        L = style['lo'] + (style['hi'] - style['lo']) * t
        h = toward(hue, 275, style['shift'] * (1 - t)) if t < 0.5 else toward(hue, 95, style['shift'] * t)
        bump = 0.55 + 0.45 * (1 - abs(2 * t - 1) ** 1.6)  # most vivid in the middle, calmer at the ends
        out.append(oklch_hex(L, style['chroma'] * bump, h))
    return out

def neutrals(style: dict, steps: int):
    out = []
    for i in range(steps):
        t = i / (steps - 1)
        L = (style['lo'] - 0.08) + (min(0.985, style['hi'] + 0.04) - (style['lo'] - 0.08)) * t
        out.append(oklch_hex(max(0.08, L), style['neutral'], 270 if t < 0.5 else 85))
    return out

def make(style_id: str, size: int):
    st = STYLES[style_id]
    n, hues, steps = LAYOUT[size]
    colours = neutrals(st, n)
    for h in hues:
        colours += ramp(st, h, steps)
    assert len(colours) == size, (style_id, size, len(colours))
    assert len(set(colours)) == size, f'duplicate colour in {style_id}-{size}'
    return colours, n, hues, steps

def check(colours, n, hues, steps, name):
    ls = [lightness(c) for c in colours]
    assert all(a < b for a, b in zip(ls[:n], ls[1:n])), f'{name}: neutrals not rising'
    for k in range(len(hues)):
        r = ls[n + k * steps: n + (k + 1) * steps]
        assert all(b - a > 0.04 for a, b in zip(r, r[1:])), f'{name}: ramp {k} has steps closer than 4 points of lightness: {[round(x, 2) for x in r]}'

def main() -> None:
    for sid, st in STYLES.items():
        for size in LAYOUT:
            colours, n, hues, steps = make(sid, size)
            name = f'Drills {st["title"]} {size}'
            check(colours, n, hues, steps, name)
            text = (f'name: {name}\n'
                    f'colours: [{", ".join(chr(34) + c + chr(34) for c in colours)}]\n'
                    f'source: "original, generated by tools/make-palettes.py ({st["blurb"]}). Layout: {n} neutrals, then {len(hues)} ramps of {steps} (dark to light, hue shifted toward blue in the shadows and toward yellow in the lights)"\n'
                    f'author: Pixel Drills contributors\n'
                    f'licence: CC BY-SA 4.0\n')
            (OUT / f'drills-{sid}-{size}.yaml').write_text(text)
            print(name, len(colours))

if __name__ == '__main__':
    main()
