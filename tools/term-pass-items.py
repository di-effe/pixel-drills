#!/usr/bin/env python3
"""Items and exercise briefs that use a key term BEFORE the lesson that defines it (course order, by module).
Reuses the term list and lesson scan of tools/term-pass.py. Usage: tools/term-pass-items.py [--all]
A hit is a hint, not an error: ordinary words ('value', 'step') are listed only for the terms in STRICT."""
import re, sys, glob, os, yaml
src = open(os.path.join(os.path.dirname(__file__), 'term-pass.py')).read().split("print(f'{len(lessons)}")[0]
exec(src)
mod_index = {m['id']: i for i, (_, _, m) in enumerate(mods)}
# the module whose lesson first defines each term in bold
def_mod = {}
for term, rx in TERMS.items():
    for li, (mid, lp, t) in enumerate(lessons):
        if any(re.search(rx, m.group(1), flags=re.I) for m in re.finditer(r'\*\*([^*]+)\*\*', t)):
            def_mod[term] = mod_index[mid]; break
# everyday words that are fine anywhere
EVERYDAY = {'step', 'run', 'value', 'contrast', 'noise', 'tile', 'cycle', 'frame (animation)', 'palette', 'sprite', 'canvas', 'curve', 'outline', 'highlight', 'spacing', 'double', 'coverage', 'seam', 'cluster', 'silhouette', 'ratio', 'saturation', 'hue', 'temperature', 'harmony'}
def texts(x):
    if isinstance(x, str): yield x
    elif isinstance(x, dict):
        for k, v in x.items():
            if k in ('id', 'type', 'skills', 'difficulty', 'figure', 'autoChecks', 'palette', 'reviewPrompt'): continue
            yield from texts(v)
    elif isinstance(x, list):
        for v in x: yield from texts(v)
hits = []
for mi, (_, d, m) in enumerate(mods):
    files = sorted(glob.glob(os.path.join(d, 'items', '*.yaml')) + glob.glob(os.path.join(d, 'exercises', '*.yaml')))
    for f in files:
        data = yaml.safe_load(open(f))
        entries = data if isinstance(data, list) else [data]
        for e in entries:
            if not isinstance(e, dict): continue
            body = ' \n'.join(texts({k: v for k, v in e.items() if k not in ('explain', 'hint')}))
            full = ' \n'.join(texts(e))
            for term, rx in TERMS.items():
                if term not in def_mod or def_mod[term] <= mi: continue
                if term in EVERYDAY and '--all' not in sys.argv: continue
                mm = re.search(rx, body, flags=re.I)   # only text the learner must READ to answer: prompt, options, brief, rubric
                if mm: hits.append((m['id'], os.path.relpath(f, d), e.get('id'), term, def_mod[term], body[max(0, mm.start()-60):mm.end()+50].replace('\n', ' ')))
print(f'{len(hits)} hits')
for h in hits: print(f"{h[0]} {h[1]} [{h[2]}] uses {h[3]!r} (defined in module #{h[4]}): ...{h[5]}...")
