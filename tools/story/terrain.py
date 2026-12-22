"""Pure terrain compiler. Authored shapes in, existing metatiles out."""


def compile_terrain(spec, assets):
    w, h = spec["width"], spec["height"]
    b = [spec["ground"]] * (w * h)

    def put(x, y, tile, flags=0x400):
        assert 0 <= x < w and 0 <= y < h
        b[y * w + x] = flags | tile

    def stamp(name, x, y):
        a = assets[name]
        for dy in range(a["height"]):
            for dx in range(a["width"]):
                assert 0 <= x + dx < w and 0 <= y + dy < h
                b[(y + dy) * w + x + dx] = a["blocks"][dy * a["width"] + dx]

    # Author the forest silhouette as occupied cells, then choose complete canopy,
    # trunk and root metatiles from the surrounding forest. Adjoining groves merge.
    forest = {
        (x, y)
        for y in range(h)
        for x in range(w)
        if x < 2 or x >= w - 2 or y < 2 or y >= h - 3
    }
    for x, y, fw, fh in spec["groves"] + spec.get("forest_extensions", []):
        assert x % 2 == 0 and fw % 2 == 0
        forest.update((x + dx, y + dy) for dx in range(fw) for dy in range(fh))
    for x, y in spec.get("openings", []):
        forest.discard((x, y))

    def wooded(x, y):
        # Outside the map is the repeating forest border.
        return x < 0 or x >= w or y < 0 or y >= h or (x, y) in forest

    for x, y in sorted(forest):
        side = x % 2
        if not wooded(x, y - 1):
            assert y % 2 == 1, "Canopy must begin on an odd row"
            tile = 0x1CE + side
        elif not wooded(x, y + 1):
            assert y % 2 == 1, "Roots must end on an odd row"
            exposed = not wooded(x + (1 if side else -1), y)
            tile = (0x1E6 if exposed else 0x1E4) + side
        elif y % 2 == 0:
            exposed = not wooded(x + (1 if side else -1), y)
            capped = not wooded(x, y - 2)
            tile = (0x1D6 if exposed and capped else 0x1D4) + side
        else:
            tile = 0x1DC + side
        put(x, y, tile)

    roads = set()
    road_tiles = spec.get("road_tiles", (
        (0x1D0, 0x1D1, 0x1D2), (0x1D8, 0x1D9, 0x1DA), (0x1E0, 0x1E1, 0x1E2)
    ))
    assert len(road_tiles) == 3 and all(len(row) == 3 for row in road_tiles)
    for x, y, rw, rh in spec["roads"]:
        roads.update((x + dx, y + dy) for dx in range(rw) for dy in range(rh))
    for x, y in roads:
        north, south = (x, y - 1) not in roads, (x, y + 1) not in roads
        west, east = (x - 1, y) not in roads, (x + 1, y) not in roads
        row = 0 if north else 2 if south else 1
        col = 0 if west else 2 if east else 1
        tile = road_tiles[row][col]
        put(x, y, tile, 0x3000)
    for px, py, pw, ph in spec.get("ponds", []):
        for dy in range(ph):
            for dx in range(pw):
                if dy == 0:
                    tile = 0xB0 if dx == 0 else 0xB2 if dx == pw - 1 else 0xB1
                elif dy == ph - 1:
                    tile = 2
                else:
                    tile = 0xB8 if dx == 0 else 0xBA if dx == pw - 1 else 0xA1
                put(px + dx, py + dy, tile, 0x3000 if dy == ph - 1 else 0x1000)
    # The pond's northern inlet extends into the clearing above its main basin.
    for px, py, pw, ph in spec.get("ponds", []):
        put(px + 2, py - 1, 0xB0, 0x1000)
        for dx in range(3, pw - 1):
            put(px + dx, py - 1, 0xB1, 0x1000)
        put(px + pw - 1, py - 1, 0xB2, 0x1000)
        put(px + 2, py, 0xC0, 0x1000)
        for dx in range(3, pw - 1):
            put(px + dx, py, 0xA1, 0x1000)
        put(px + pw - 1, py, 0xBA, 0x1000)
    for p in spec["placements"]:
        stamp(p["prefab"], p["x"], p["y"])
    for x, y, block in spec.get("decorations", []):
        put(x, y, block & 1023, block & ~1023)

    for x, y, rw, rh in spec.get("grass", []):
        for dy in range(rh):
            for dx in range(rw):
                put(x + dx, y + dy, 0xD, 0x3000)
    return b
