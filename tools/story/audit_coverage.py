"""Report current map and shared trainer dialogue changes and non-dialogue script edits against HEAD.

This is an inventory, not proof of narrative completeness or runtime correctness.
"""
from pathlib import Path
import json
import re
import subprocess

ROOT=Path(__file__).resolve().parents[2]

def blocks(source):
    return {m[1]:m[2] for m in re.finditer(r'^(\w+)::?\n((?:\t.string .*\n)+)',source,re.M)}

def commands(source):
    return re.sub(r'^\s*\.string .*\n','',source,flags=re.M)

result=[]
for path in sorted((ROOT/'data/maps').glob('*/scripts.inc')) + [ROOT/'data/text/trainers.inc']:
    rel=str(path.relative_to(ROOT))
    old=subprocess.run(['git','show','HEAD:'+rel],cwd=ROOT,capture_output=True,text=True)
    source=path.read_text()
    current,base=blocks(source),blocks(old.stdout)
    changed=[label for label,text in current.items() if base.get(label)!=text]
    if changed or source!=old.stdout:
        result.append({'map':('@trainers' if path.name == 'trainers.inc' else path.parent.name),'dialogue_blocks':len(current),
                       'changed_dialogue_blocks':len(changed),'changed_labels':changed,
                       'non_dialogue_script_changed':commands(source)!=commands(old.stdout),
                       'new_map_script':old.returncode!=0})
print(json.dumps(result,indent=2))
