"""Spatial design diagnostics, complementary to tile-edge validation.

Learn from an immutable vanilla revision, then compare authored outdoor maps.
Distances are in 16px metatiles. Reports are review prompts, never aesthetic
proofs or generation targets. Semantic IDs below apply ONLY to General tiles.
Collision/height clearance is a geometry proxy, not full movement simulation.

  python tools/story/map_composition.py learn /tmp/composition-reference.json
  python tools/story/map_composition.py inspect /tmp/composition-reference.json Lowwater_Haven --output /tmp/haven.json
"""
import argparse
from collections import deque
import io
import json
import math
from pathlib import Path
import subprocess
import tarfile

from tile_neighbors import ROOT, VANILLA, words

BARE = {1, 2}
PATH = {0x1D0, 0x1D1, 0x1D2, 0x1D8, 0x1D9, 0x1DA,
        0x1E0, 0x1E1, 0x1E2, 0x206, 0x207,
        0x118, 0x119, 0x11A, 0x120, 0x121, 0x122, 0x128, 0x129, 0x12A}
TREE = {0x1CE, 0x1CF, 0x1D4, 0x1D5, 0x1D6, 0x1D7,
        0x1DC, 0x1DD, 0x1E4, 0x1E5, 0x1E6, 0x1E7}


def category(block):
    tile = block & 1023
    if tile in BARE:
        return 'ground'
    if tile in PATH:
        return 'path'
    if tile in TREE:
        return 'tree'
    if tile == 13:
        return 'tall_grass'
    if block >> 12 == 1:
        return 'water'
    return 'other'


def walkable(block):
    return not block & 0xC00 and block >> 12 == 3


def quantile(values, p):
    ordered = sorted(values)
    return ordered[max(0, math.ceil(len(ordered) * p) - 1)] if ordered else None


def distances(width, height, seeds, allowed=None):
    result = {p: 0 for p in seeds}
    queue = deque(result)
    while queue:
        x, y = queue.popleft()
        for p in ((x-1, y), (x+1, y), (x, y-1), (x, y+1)):
            if (0 <= p[0] < width and 0 <= p[1] < height
                    and p not in result and (allowed is None or p in allowed)):
                result[p] = result[x, y] + 1
                queue.append(p)
    return result


def analyze(layout, blocks, events):
    if layout['primary_tileset'] != 'gTileset_General':
        raise ValueError('Composition taxonomy only supports General outdoor tiles')
    w, h = layout['width'], layout['height']
    if len(blocks) != w * h:
        raise ValueError('Block count does not match dimensions')
    cells = {(x, y): blocks[y*w+x] for y in range(h) for x in range(w)}
    land = {p for p, b in cells.items() if walkable(b)}
    if not land:
        raise ValueError('No ordinary walkable land')
    kinds = {p: category(b) for p, b in cells.items()}
    # Two separate distances: decorative flowers cannot hide an oversized clearing.
    edge = distances(w, h, set(cells)-land)
    feature = distances(w, h, [p for p in cells if kinds[p] != 'ground'])
    paths = {p for p in land if kinds[p] == 'path'}
    path_distance = distances(w, h, paths, land)
    # Treat only non-ground exterior warp cells as entrances. Route boundary
    # warps on ordinary ground are not building doors.
    entrances = []
    for e in events.get('warp_events', []):
        p = (e['x'], e['y'])
        if p not in cells or kinds[p] in ('ground', 'path', 'water', 'tall_grass'):
            continue
        approach = (p[0], p[1]+1)
        entrances.append({'door': list(p), 'approach': list(approach),
                          'path_steps': path_distance.get(approach)})
    runs = []
    for horizontal in (True, False):
        for outer in range(h if horizontal else w):
            start = None
            for inner in range((w if horizontal else h)+1):
                p = (inner, outer) if horizontal else (outer, inner)
                bare = p in land and kinds[p] == 'ground'
                if bare and start is None:
                    start = inner
                if not bare and start is not None:
                    runs.append({'start': [start, outer] if horizontal else [outer, start],
                                 'direction': 'E' if horizontal else 'S', 'length': inner-start})
                    start = None
    # A GBA view is 15 x 10 metatiles. Evaluate views centered on walkable land,
    # excluding off-map area from the denominator (no imaginary border density).
    views = []
    for x, y in sorted(land):
        visible = [(xx, yy) for yy in range(max(0, y-4), min(h, y+6))
                   for xx in range(max(0, x-7), min(w, x+8))]
        fraction = sum(kinds[p] == 'ground' for p in visible)/len(visible)
        views.append({'center': [x, y], 'bare_fraction': round(fraction, 3)})
    # Multi-cell relationships: how often each feature has another of the same
    # kind 2/4/8 cells away, horizontally or vertically. This exposes broad
    # repetitions and clustering that immediate N/E/S/W checks cannot see.
    patterns = {}
    for kind in ('ground', 'path', 'tree', 'tall_grass'):
        patterns[kind] = {}
        for radius in (2, 4, 8):
            pairs = [(p, q) for p in cells if kinds[p] == kind
                     for q in ((p[0]+radius, p[1]), (p[0], p[1]+radius),
                               (p[0]-radius, p[1]), (p[0], p[1]-radius)) if q in cells]
            patterns[kind][str(radius)] = (round(sum(kinds[q] == kind for p, q in pairs)/len(pairs), 3)
                                           if pairs else None)
    fallback = w+h  # All-ground maps must score as empty, not silently disappear.
    metrics = {
        'open_clearance_p90': quantile([edge.get(p, fallback) for p in land], .9),
        'feature_distance_p90': quantile([feature.get(p, fallback) for p in land], .9),
        'longest_bare_run': max((r['length'] for r in runs), default=0),
        'view_bare_fraction_p90': quantile([v['bare_fraction'] for v in views], .9),
        'door_path_steps_max': max((e['path_steps'] for e in entrances if e['path_steps'] is not None), default=None),
    }
    return {'metrics': metrics, 'land_fraction': round(len(land)/len(cells), 3),
            'entrances': entrances, 'distance_patterns': patterns,
            'open_clearings': sorted(({'center': list(p), 'radius': edge.get(p, fallback)} for p in land),
                                    key=lambda v: (-v['radius'], v['center']))[:8],
            'bare_runs': sorted(runs, key=lambda r: -r['length'])[:8],
            'empty_views': sorted(views, key=lambda v: -v['bare_fraction'])[:8]}


def cohort(events):
    return {'MAP_TYPE_TOWN': 'settlement', 'MAP_TYPE_CITY': 'settlement',
            'MAP_TYPE_ROUTE': 'route'}.get(events['map_type'])


def learn(revision=VANILLA):
    revision = subprocess.check_output(['git', 'rev-parse', revision+'^{commit}'], cwd=ROOT, text=True).strip()
    raw = subprocess.check_output(['git', 'archive', revision, 'data/layouts', 'data/maps'], cwd=ROOT)
    with tarfile.open(fileobj=io.BytesIO(raw)) as archive:
        files = {m.name: archive.extractfile(m).read() for m in archive if m.isfile()}
    layouts = {l['id']: l for l in json.loads(files['data/layouts/layouts.json'])['layouts']}
    samples, skipped, seen = [], [], set()
    for path, raw in sorted(files.items()):
        if not path.startswith('data/maps/') or not path.endswith('/map.json'):
            continue
        m = json.loads(raw)
        l = layouts[m['layout']]
        group = cohort(m)
        if not group or l['primary_tileset'] != 'gTileset_General' or l['id'] in seen:
            continue
        seen.add(l['id'])
        try:
            result = analyze(l, words(files[l['blockdata_filepath']]), m)
            if result['land_fraction'] < .2:
                raise ValueError('Predominantly water; compare separately')
        except ValueError as e:
            skipped.append({'map': m['name'], 'reason': str(e)})
            continue
        samples.append({'map': m['name'], 'cohort': group, 'tileset': l['secondary_tileset'],
                        'metrics': result['metrics'], 'distance_patterns': result['distance_patterns']})
    return {'version': 1, 'revision': revision, 'samples': samples, 'skipped': skipped,
            'scope': 'General outdoor land maps; map-weighted reference ranges, not aesthetic proof'}


def compare(model, events, result):
    samples = [s for s in model['samples'] if s['cohort'] == cohort(events)]
    if len(samples) < 3:
        raise ValueError('Too few comparable vanilla maps')
    ranges, warnings = {}, []
    for key, value in result['metrics'].items():
        values = [s['metrics'][key] for s in samples if s['metrics'][key] is not None]
        if not values:
            continue
        ranges[key] = {'p10': quantile(values, .1), 'median': quantile(values, .5), 'p90': quantile(values, .9)}
        if value is not None and value > ranges[key]['p90']:
            warnings.append(f'{key}: {value} exceeds vanilla {cohort(events)} p90 {ranges[key]["p90"]}')
    for e in result['entrances']:
        if e['path_steps'] is None:
            warnings.append(f'Entrance {e["door"]} has no walkable connection to a marked path')
    pattern_ranges = {}
    for kind, radii in result['distance_patterns'].items():
        pattern_ranges[kind] = {}
        for radius in radii:
            values = [s['distance_patterns'][kind][radius] for s in samples
                      if s['distance_patterns'][kind][radius] is not None]
            pattern_ranges[kind][radius] = {label: quantile(values, q)
                                            for label, q in [('p10', .1), ('median', .5), ('p90', .9)]}
    return {'reference_revision': model['revision'], 'reference_maps': [s['map'] for s in samples],
            'ranges': ranges, 'pattern_ranges': pattern_ranges, 'warnings': warnings}


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest='command', required=True)
    learn_p = sub.add_parser('learn'); learn_p.add_argument('output', type=Path)
    learn_p.add_argument('--revision', default=VANILLA)
    inspect_p = sub.add_parser('inspect'); inspect_p.add_argument('reference', type=Path)
    inspect_p.add_argument('map'); inspect_p.add_argument('--output', type=Path)
    a = p.parse_args()
    if a.command == 'learn':
        model = learn(a.revision)
        a.output.write_text(json.dumps(model, indent=2)+'\n')
        print(f'Learned {len(model["samples"])} outdoor maps at {model["revision"]}')
    else:
        m = json.loads((ROOT/'data/maps'/a.map/'map.json').read_text())
        l = next(l for l in json.loads((ROOT/'data/layouts/layouts.json').read_text())['layouts'] if l['id'] == m['layout'])
        result = analyze(l, words((ROOT/l['blockdata_filepath']).read_bytes()), m)
        result.update(compare(json.loads(a.reference.read_text()), m, result))
        result['map'] = a.map
        output = json.dumps(result, indent=2)+'\n'
        if a.output:
            a.output.write_text(output)
        print(json.dumps({'map': a.map, 'metrics': result['metrics'], 'warnings': result['warnings']}, indent=2))
