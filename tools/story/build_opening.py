"""Compile authored opening terrain; reject unseen vanilla tile neighbours."""
from pathlib import Path
import json
import struct
from tile_neighbors import learn, violations

ROOT = Path(__file__).resolve().parents[2]
content = ROOT/'content/opening'
spec = json.loads((content/'layout.json').read_text())
assets = json.loads((content/'prefabs.json').read_text())
w, h = spec['width'], spec['height']
b = [spec['ground']] * (w*h)


def put(x, y, tile, flags=0x400):
    assert 0 <= x < w and 0 <= y < h
    b[y*w+x] = flags | tile


def stamp(name, x, y):
    a = assets[name]
    for dy in range(a['height']):
        for dx in range(a['width']):
            assert 0 <= x+dx < w and 0 <= y+dy < h
            b[(y+dy)*w+x+dx] = a['blocks'][dy*a['width']+dx]


# Author the forest silhouette as occupied cells, then choose complete canopy,
# trunk and root metatiles from the surrounding forest. Adjoining groves merge.
forest = {(x, y) for y in range(h) for x in range(w)
          if x < 2 or x >= w-2 or y < 2 or y >= h-3}
for x, y, fw, fh in spec['groves'] + spec.get('forest_extensions', []):
    assert x % 2 == 0 and fw % 2 == 0
    forest.update((x+dx, y+dy) for dx in range(fw) for dy in range(fh))
for y in (0, 1):
    for x in (10, 11):
        forest.discard((x, y))

def wooded(x, y):
    # Outside the map is the repeating forest border.
    return x < 0 or x >= w or y < 0 or y >= h or (x, y) in forest

for x, y in sorted(forest):
    side = x % 2
    if not wooded(x, y-1):
        assert y % 2 == 1, 'Canopy must begin on an odd row'
        tile = 0x1ce + side
    elif not wooded(x, y+1):
        assert y % 2 == 1, 'Roots must end on an odd row'
        exposed = not wooded(x + (1 if side else -1), y)
        tile = (0x1e6 if exposed else 0x1e4) + side
    elif y % 2 == 0:
        exposed = not wooded(x + (1 if side else -1), y)
        capped = not wooded(x, y-2)
        tile = (0x1d6 if exposed and capped else 0x1d4) + side
    else:
        tile = 0x1dc + side
    put(x, y, tile)

roads = set()
for x, y, rw, rh in spec['roads']:
    roads.update((x+dx, y+dy) for dx in range(rw) for dy in range(rh))
for x, y in roads:
    north, south = (x,y-1) not in roads, (x,y+1) not in roads
    west, east = (x-1,y) not in roads, (x+1,y) not in roads
    row = 0 if north else 2 if south else 1
    col = 0 if west else 2 if east else 1
    tile = ((0x1d0,0x1d1,0x1d2),(0x1d8,0x1d9,0x1da),(0x1e0,0x1e1,0x1e2))[row][col]
    put(x, y, tile, 0x3000)
for px, py, pw, ph in spec.get('ponds', []):
    for dy in range(ph):
        for dx in range(pw):
            if dy == 0:
                tile = 0xb0 if dx == 0 else 0xb2 if dx == pw-1 else 0xb1
            elif dy == ph-1:
                tile = 2
            else:
                tile = 0xb8 if dx == 0 else 0xba if dx == pw-1 else 0xa1
            put(px+dx, py+dy, tile, 0x3000 if dy == ph-1 else 0x1000)
# The pond's northern inlet extends into the clearing above its main basin.
for px, py, pw, ph in spec.get('ponds', []):
    put(px+2, py-1, 0xb0, 0x1000)
    for dx in range(3, pw-1):
        put(px+dx, py-1, 0xb1, 0x1000)
    put(px+pw-1, py-1, 0xb2, 0x1000)
    put(px+2, py, 0xc0, 0x1000)
    for dx in range(3, pw-1):
        put(px+dx, py, 0xa1, 0x1000)
    put(px+pw-1, py, 0xba, 0x1000)
for p in spec['placements']:
    stamp(p['prefab'], p['x'], p['y'])
for x, y, block in spec.get('decorations', []):
    put(x, y, block & 1023, block & ~1023)

layouts_file = ROOT/'data/layouts/layouts.json'
layouts = json.loads(layouts_file.read_text())
layout = next(l for l in layouts['layouts'] if l['id'] == 'LAYOUT_LITTLEROOT_TOWN')
layout.update(width=w, height=h)
errors = violations(learn(), layout, b)
if errors:
    raise ValueError(f'{len(errors)} unseen vanilla tile neighbours:\n' + json.dumps(errors, indent=2))
# Validate before publishing any generated inputs.
formatted = json.dumps(layouts, indent=2) + '\n'
layouts_file.write_text(formatted)
(ROOT/'data/layouts/LittlerootTown/map.bin').write_bytes(struct.pack('<'+'H'*len(b), *b))
(ROOT/'data/maps/LittlerootTown/map.json').write_bytes((content/'town.json').read_bytes())
(ROOT/'data/maps/LittlerootTown/scripts.inc').write_text('@ Generated from content/opening/scripts.inc\n'+(content/'scripts.inc').read_text())
(ROOT/'include/story_opening.h').write_text(
    '#ifndef GUARD_STORY_OPENING_H\n#define GUARD_STORY_OPENING_H\n'
    '#define STORY_HOME_MAP MAP_LITTLEROOT_TOWN\n'
    f'#define STORY_START_X {spec["start"][0]}\n#define STORY_START_Y {spec["start"][1]}\n#endif\n')
print(f'Authored {w}x{h} opening compiled; no unseen vanilla tile neighbours')
