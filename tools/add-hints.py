#!/usr/bin/env python3
"""Insert `hint:` lines into authored item files. Usage: add-hints.py <module-dir> <hints.json>   (hints.json: {itemId: hintText})
Inserts after the item's `  difficulty:` line, skips items that already have a hint, and reports ids that were not found."""
import sys, glob, json, re
mod, hints_file = sys.argv[1], sys.argv[2]
hints = json.load(open(hints_file))
left = dict(hints)
for f in sorted(glob.glob(f'content/packs/core/{mod}/items/*.yaml')):
    lines = open(f).read().split('\n')
    out, i, changed = [], 0, 0
    while i < len(lines):
        out.append(lines[i])
        m = re.match(r'^- id: (\S+)\s*$', lines[i])
        if m and m.group(1) in left:
            iid = m.group(1)
            j = i + 1
            block = []
            while j < len(lines) and not lines[j].startswith('- id:'):
                block.append(lines[j]); j += 1
            if any(re.match(r'^  hint:', b) for b in block):
                del left[iid]
            else:
                text = left.pop(iid).replace('\\', '\\\\').replace('"', '\\"')
                for k, b in enumerate(block):
                    out.append(b)
                    if re.match(r'^  difficulty:', b):
                        out.append(f'  hint: "{text}"'); changed += 1
                i = j - 1
        i += 1
    if changed: open(f, 'w').write('\n'.join(out)); print(f'{f}: +{changed}')
if left: print('NOT FOUND:', sorted(left))
