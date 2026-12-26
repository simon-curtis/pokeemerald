# Working on this game

## Map edges

The screen shows 7 tiles to each side of the player and 5 above and below. Past the edge of a map the game repeats the four tiles of the layout's `border.bin`, unless another map is connected there. A road, fence, cliff or shore that stops at the edge is seen cut off by those tiles.

Lay maps out so that scenery runs on, blocked, for at least 7 tiles beside and 5 tiles above or below the last tile the player can stand on. After creating or changing a map, check it from the map builder's checkout (`~/git/map-builder`), or with its MCP tools `check_edges`, `finish_edge` and `show_map`:

```bash
bun run edges <this folder>                                             # what is unfinished; exits with 1 when something is
bun run edges <this folder> --map <Name> --finish south                 # carry the scenery on out of view
bun run edges <this folder> --map <Name> --picture view.png --at 13,43  # the game screen with the player on that tile
```

A map is done when the check lists nothing for it and you have looked at the pictures from its outermost walkable tiles.

## Drawing anything

This holds for everything drawn for the game: tiles, objects, buildings, people, animals, items and pictures.

1. **Read `docs/drawing-tiles.md` in the map builder's checkout (`~/git/map-builder`) from start to end before the first model**, or call its MCP tool `drawing_guide`. Whoever hands drawing to another agent hands over the guide with it.
2. **Make every drawing as a model in Blender with the map builder's `render_models`.** Its camera, light, ramps, outlines and shade are the ones that passed review. A script of your own starts without any of that. When `render_models` cannot do what a drawing needs, say so to the person and settle it with them before you build something else.
3. **Start from a finished example.** For things, the models of Matins: `data/tilesets/secondary/matins/models.json` in `~/git/pokemon-vesper`. It holds them by name; `render_models` takes the ones you pick as `{"models": [...]}`. For people, the nearest one in `docs/people/vesper.py` in the map builder's checkout, drawn with `docs/people/make.py`.

`render_models`, `show_tileset`, `read_tiles`, `lock_palette`, `proof_tiles` and `draw_tiles` also run without MCP:

```bash
bun run perform <this folder> <operation> <input.json> --picture proof.png
```
