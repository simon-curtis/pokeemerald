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
