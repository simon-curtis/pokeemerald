"""Inventory unchanged and rewritten route trainer text against HEAD.

Run after a dialogue batch:
  python tools/story/audit_routes.py > tools/story/route_trainer_inventory.json
This reports text coverage, not story quality or playability.
"""
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[2]
source = (ROOT / 'data/text/trainers.inc').read_text()
old = subprocess.run(['git', 'show', 'HEAD:data/text/trainers.inc'], cwd=ROOT,
                     capture_output=True, text=True, check=True).stdout
pattern = r'^(Route\d+_\w+)::?\n((?:\t.string .*\n)+)'
base = {m[1]: m[2] for m in re.finditer(pattern, old, re.M)}
inventory = {}
for match in re.finditer(pattern, source, re.M):
    route = match[1].split('_')[0]
    entry = inventory.setdefault(route, {'rewritten': 0, 'unchanged_labels': []})
    if base.get(match[1]) == match[2]:
        entry['unchanged_labels'].append(match[1])
    else:
        entry['rewritten'] += 1
print(json.dumps(inventory, indent=2))
