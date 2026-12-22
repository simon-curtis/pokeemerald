"""Inventory traversal-affecting changes against HEAD; not a whole-game playthrough.

Reports geometry, event metadata and unchanged traversal engines separately.
Run from the repository root; output is JSON suitable for the completion audit.
"""
from pathlib import Path
import hashlib
import json
import subprocess

ROOT = Path(__file__).resolve().parents[2]

def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT)

def old_json(path):
    return json.loads(git('show', 'HEAD:'+path))

changed = git('diff', '--name-only', 'HEAD', '--', 'data', 'src', 'include').decode().splitlines()
new = git('ls-files', '--others', '--exclude-standard', '--', 'data', 'src', 'include').decode().splitlines()
metadata = [p for p in changed+new if p.startswith('data/maps/') and p.endswith('/map.json')]
geometry = [p for p in changed+new if p.startswith(('data/layouts/', 'data/tilesets/')) and p.endswith('.bin')]
engines = ['src/'+n+'.c' for n in ['fieldmap', 'field_player_avatar', 'field_tasks', 'metatile_behavior', 'bike', 'fldeff_cut', 'fldeff_rocksmash', 'fldeff_strength']]
engine_evidence = {}
for p in engines:
    current = (ROOT/p).read_bytes()
    engine_evidence[p] = {'identical_to_HEAD': current == git('show', 'HEAD:'+p), 'sha256': hashlib.sha256(current).hexdigest()}
groups = 'data/maps/map_groups.json'
before, after = old_json(groups), json.loads((ROOT/groups).read_text())
# Appending maps within one group leaves existing IDs and every other group intact.
map_ids_stable = all(after.get(k, [])[:len(v)] == v for k, v in before.items())
layouts = 'data/layouts/layouts.json'
a, b = old_json(layouts)['layouts'], json.loads((ROOT/layouts).read_text())['layouts']
report = {
    'scope': 'Static differential evidence, not runtime traversal or balance proof',
    'base_commit': git('rev-parse', 'HEAD').decode().strip(),
    'rom_sha256': hashlib.sha256((ROOT/'pokeemerald.gba').read_bytes()).hexdigest(),
    'existing_map_ids_preserved': map_ids_stable,
    'existing_layout_definitions_preserved': b[:len(a)] == a,
    'changed_or_new_geometry': sorted(set(geometry)),
    'changed_or_new_map_metadata': sorted(set(metadata)),
    'traversal_engines': engine_evidence,
}
print(json.dumps(report, indent=2))
