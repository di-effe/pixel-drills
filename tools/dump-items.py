#!/usr/bin/env python3
"""Compact view of a module's authored items (id | difficulty | prompt || correct answer), for writing hints."""
import sys, glob, yaml
mod = sys.argv[1]
for f in sorted(glob.glob(f'content/packs/core/{mod}/items/*.yaml')):
    for it in yaml.safe_load(open(f)) or []:
        if it.get('hint'): continue
        t = it['type']
        if t == 'mcq':
            opts = it.get('options', [])
            ok = ' / '.join(o['text'] for o in opts if o.get('correct')) or ('(per slot: ' + '; '.join(f'{k}={v}' for k, v in list((it.get('answers') or {}).items())[:3]) + ')')
        else:
            ok = '(' + t + ')'
        slots = f" slots={ {k: v for k, v in (it.get('slots') or {}).items()} }" if it.get('slots') else ''
        print(f"{it['id']} | d{it['difficulty']} | {it['prompt']}{slots} || {ok}"[:330])
