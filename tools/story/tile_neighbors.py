"""Learn directional metatile adjacency from an immutable vanilla Git revision.

Secondary-dependent art is scoped to the exact primary/secondary tileset pair.
General metatiles made entirely of primary graphics and primary palettes may
reuse observations from other General maps: their rendered art is identical.
Collision and
height bits are deliberately excluded: this checks art, not movement. An unseen
pair is a review error, not proof that the engine cannot render it; observed
pairs likewise do not prove complete buildings or playable scripts.

  python tools/story/tile_neighbors.py learn /tmp/vanilla-neighbors.json
  python tools/story/tile_neighbors.py check /tmp/vanilla-neighbors.json LittlerootTown
"""
import argparse
from collections import defaultdict
import io
import json
from pathlib import Path
import struct
import subprocess
import tarfile

ROOT = Path(__file__).resolve().parents[2]
VANILLA = '731ad5bfd'
DIRECTIONS = {'N': (0, -1), 'E': (1, 0), 'S': (0, 1), 'W': (-1, 0)}


def words(raw):
    return list(struct.unpack('<' + 'H' * (len(raw) // 2), raw))


def bank(layout):
    return layout['primary_tileset'] + '/' + layout['secondary_tileset']


def learn(revision=VANILLA):
    revision = subprocess.check_output(['git', 'rev-parse', revision + '^{commit}'], cwd=ROOT, text=True).strip()
    raw = subprocess.check_output(['git', 'archive', revision, 'data/layouts',
                                   'data/tilesets/primary/general/metatiles.bin'], cwd=ROOT)
    with tarfile.open(fileobj=io.BytesIO(raw)) as archive:
        files = {m.name: archive.extractfile(m).read() for m in archive if m.isfile()}
    layouts = json.loads(files['data/layouts/layouts.json'])['layouts']
    banks = defaultdict(dict)
    skipped = []
    for layout in layouts:
        grid = words(files[layout['blockdata_filepath']])
        w, h = layout['width'], layout['height']
        if len(grid) != w * h:
            skipped.append({'layout': layout['id'], 'reason': 'block count differs from dimensions'})
            continue
        rules = banks[bank(layout)]
        for y in range(h):
            for x in range(w):
                a = str(grid[y*w+x] & 1023)
                for direction, (dx, dy) in DIRECTIONS.items():
                    nx, ny = x+dx, y+dy
                    if not (0 <= nx < w and 0 <= ny < h):
                        continue
                    b = str(grid[ny*w+nx] & 1023)
                    evidence = rules.setdefault(a, {}).setdefault(direction, {}).setdefault(b, {'count': 0, 'example': [layout['id'], x, y]})
                    evidence['count'] += 1
    # An ordinary dirt-path corner must not be rejected merely because the
    # source town uses another building tileset. Share only byte-verifiable
    # primary art; any secondary tile or palette reference keeps bank isolation.
    definitions = words(files['data/tilesets/primary/general/metatiles.bin'])
    shared_ids = {str(n) for n in range(min(512, len(definitions)//8))
                  if all((v & 1023) < 512 and (v >> 12) < 6
                         for v in definitions[n*8:n*8+8])}
    shared = {}
    for key, rules in banks.items():
        if not key.startswith('gTileset_General/'):
            continue
        for a in shared_ids & rules.keys():
            for direction, neighbors in rules[a].items():
                for b in shared_ids & neighbors.keys():
                    pair = (a, direction, b)
                    if pair not in shared:
                        shared[pair] = dict(neighbors[b], source_bank=key, scope='identical primary art')
    for key, rules in banks.items():
        if key.startswith('gTileset_General/'):
            for (a, direction, b), evidence in shared.items():
                rules.setdefault(a, {}).setdefault(direction, {}).setdefault(b, evidence.copy())
    return {'version': 2, 'revision': revision, 'layouts': len(layouts)-len(skipped),
            'skipped': skipped, 'shared_primary_ids': sorted(map(int, shared_ids)), 'banks': dict(banks)}


def violations(model, layout, grid):
    w, h = layout['width'], layout['height']
    if len(grid) != w*h:
        raise ValueError('Block count does not match dimensions')
    key = bank(layout)
    if key not in model['banks']:
        raise ValueError('No vanilla examples for tileset pair: ' + key)
    rules = model['banks'][key]
    errors = []
    # E/S visit each undirected edge once. Learning records all four directions.
    for y in range(h):
        for x in range(w):
            a = grid[y*w+x] & 1023
            for direction in ('E', 'S'):
                dx, dy = DIRECTIONS[direction]; nx, ny = x+dx, y+dy
                if nx >= w or ny >= h:
                    continue
                b = grid[ny*w+nx] & 1023
                if str(b) not in rules.get(str(a), {}).get(direction, {}):
                    errors.append({'x': x, 'y': y, 'tile': hex(a), 'direction': direction,
                                   'neighbor': hex(b), 'neighbor_xy': [nx, ny]})
    return errors


def check_map(model, name):
    map_data = json.loads((ROOT/'data/maps'/name/'map.json').read_text())
    layouts = json.loads((ROOT/'data/layouts/layouts.json').read_text())['layouts']
    layout = next(l for l in layouts if l['id'] == map_data['layout'])
    return violations(model, layout, words((ROOT/layout['blockdata_filepath']).read_bytes()))


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest='command', required=True)
    l = sub.add_parser('learn'); l.add_argument('output', type=Path); l.add_argument('--revision', default=VANILLA)
    c = sub.add_parser('check'); c.add_argument('model', type=Path); c.add_argument('map')
    a = p.parse_args()
    if a.command == 'learn':
        model = learn(a.revision)
        a.output.write_text(json.dumps(model, sort_keys=True) + '\n')
        print(f"Learned {model['layouts']} vanilla layouts in {len(model['banks'])} tileset pairs at {model['revision']}")
    else:
        errors = check_map(json.loads(a.model.read_text()), a.map)
        print(json.dumps({'map': a.map, 'unseen_pairs': len(errors), 'errors': errors}, indent=2))
        raise SystemExit(bool(errors))
