#!/usr/bin/env python3
"""Where is each key term first USED, and where is it first DEFINED (in **bold**), in course order?
Reports terms used before they are defined, and terms that are never defined. Usage: tools/term-pass.py"""
import glob, re, yaml, os
mods = []
for f in sorted(glob.glob('content/packs/core/*/module.yaml')):
    d = yaml.safe_load(open(f)); mods.append((d['order'], os.path.dirname(f), d))
mods.sort(key=lambda m: m[0])
lessons = []  # (module id, path, text)
for _, d, m in mods:
    for l in m.get('lessons', []):
        t = open(os.path.join(d, l)).read()
        t = re.sub(r'^---\n.*?\n---\n', '', t, flags=re.S)
        t = re.sub(r'^#{1,4} .*$', '', t, flags=re.M)             # a heading names a term right before its definition: not a 'use'
        t = re.sub(r'```figure.*?```', '', t, flags=re.S)       # captions are not the explanation
        t = re.sub(r'```demo.*?```', '', t, flags=re.S)
        lessons.append((m['id'], l, t))
# term -> regex for a USE (any form), definition = the term (or a variant) in **bold**
TERMS = {
 'run': r'\bruns?\b', 'step': r'\bsteps?\b', 'ratio': r'\bratios?\b', 'jaggy': r'\bjagg(?:y|ies)\b', 'double': r'\bdoubles?\b',
 'L-corner': r'\bL-corners?\b', 'pixel-perfect': r'\bpixel-perfect\b', 'curve': r'\bcurves?\b', 'line weight': r'\bline weight\b',
 'primitive': r'\bprimitives?\b', 'silhouette': r'\bsilhouettes?\b', 'outline': r'\boutlines?\b', 'sel-out': r'\bsel-out\b|\bselective outline\b',
 'inner line': r'\binner lines?\b', 'value': r'\bvalue\b', 'contrast': r'\bcontrast\b', 'hue': r'\bhue\b', 'saturation': r'\bsaturation\b',
 'grayscale test': r'\bgrayscale test\b|\bgreyscale\b|\bgrayscale\b', 'negative space': r'\bnegative space\b',
 'highlight': r'\bhighlights?\b', 'halftone': r'\bhalftones?\b', 'terminator': r'\bterminator\b', 'core shadow': r'\bcore shadow\b',
 'reflected light': r'\breflected light\b', 'cast shadow': r'\bcast shadows?\b', 'occlusion': r'\bocclusion\b', 'pillow shading': r'\bpillow shad(?:ing|ed)\b',
 'banding': r'\bbanding\b', 'ramp': r'\bramps?\b', 'hue shift': r'\bhue[- ]shift(?:ed|ing)?\b', 'muddy': r'\bmuddy\b', 'palette': r'\bpalettes?\b',
 'temperature': r'\btemperature\b', 'harmony': r'\bharmon(?:y|ies)\b', 'anti-aliasing': r'\banti-alias(?:ing|ed)?\b|\bAA\b', 'notch': r'\bnotch(?:es)?\b',
 'dithering': r'\bdither(?:ing|ed)?\b', 'coverage': r'\bcoverage\b', 'Bayer': r'\bBayer\b', 'cluster': r'\bclusters?\b', 'orphan': r'\borphan(?:s| pixels?)?\b',
 'noise': r'\bnoise\b', 'tile': r'\btiles?\b', 'seamless': r'\bseamless\b', 'seam': r'\bseams?\b', 'autotile': r'\bautotiles?\b', 'decal': r'\bdecals?\b',
 'atmospheric perspective': r'\batmospheric perspective\b', 'parallax': r'\bparallax\b', 'gameplay layer': r'\bgameplay layer\b',
 'head (proportion)': r'\bheads? tall\b|\bin heads\b', 'chibi': r'\bchibi\b', 'anticipation': r'\banticipation\b', 'follow-through': r'\bfollow-through\b',
 'spacing': r'\bspacing\b', 'squash and stretch': r'\bsquash\b', 'smear': r'\bsmears?\b', 'sub-pixel': r'\bsub-pixel\b', 'boiling': r'\bboiling\b',
 'onion skin': r'\bonion skin\b', 'cycle': r'\bcycles?\b', 'isometric': r'\bisometric\b', 'three-quarter': r'\bthree-quarter\b', 'rhombus': r'\brhombus\b',
 '9-slice': r'\b9-slice\b|\bnine-slice\b', 'HUD': r'\bHUD\b', 'glyph': r'\bglyphs?\b', 'pixel density': r'\bpixel density\b|\bpixel size\b',
 'review packet': r'\breview packet\b', 'sprite': r'\bsprites?\b', '1x zoom': r'\b1×|\b1x\b', 'Aseprite': r'\bAseprite\b', 'canvas': r'\bcanvas\b', 'frame (animation)': r'\bframes?\b',
}
def definitions(text):
    return [m.group(1).lower() for m in re.finditer(r'\*\*([^*]+)\*\*', text)]
first_use, first_def = {}, {}
for li, (mid, lp, t) in enumerate(lessons):
    bolds = [(m.start(), m.group(1).lower()) for m in re.finditer(r'\*\*([^*]+)\*\*', t)]
    for term, rx in TERMS.items():
        for m in re.finditer(rx, t, flags=re.I):
            key = (li, m.start())
            after = t[m.end():m.end() + 110]
            glossed = bool(re.match(r'(-\w+)?\s*\(', after)) or bool(re.search(r'^[^.\n]{0,60}\(', after)) or bool(re.match(r'[^.\n]{0,25}\b(means|is how|is the|is a|is an|stands for)\b', after)) or bool(re.match(r'[^.\n]{0,40}:\s', after))
            if term not in first_use and not glossed: first_use[term] = (li, m.start(), t[max(0, m.start()-50):m.end()+40].replace('\n', ' '))
            elif term not in first_use and glossed: first_use[term] = None   # first use carries its own gloss: fine

        for pos, b in bolds:
            if re.search(rx, b, flags=re.I) and term not in first_def: first_def[term] = (li, pos)
print(f'{len(lessons)} lessons in course order\n')
late, never = [], []
for term in TERMS:
    u, d = first_use.get(term), first_def.get(term)
    if not u: continue
    if not d: never.append((term, u)); continue
    if (u[0], u[1]) < (d[0], d[1]) and not (u[0] == d[0] and d[1] - u[1] < 400): late.append((term, u, d))   # same lesson, within a few lines: fine
print('USED BEFORE THEY ARE DEFINED (course order):')
for term, u, d in late:
    where=lambda x: f"{lessons[x[0]][0]}/{lessons[x[0]][1]}"
    print(f" - {term!r}: first used in {where(u)}: ...{u[2]}...\n     defined later in {where(d)}")
print('\nNEVER DEFINED IN BOLD (first use):')
for term, u in never: print(f" - {term!r}: {lessons[u[0]][0]}/{lessons[u[0]][1]}: ...{u[2]}...")
