# Map builder

A browser editor for this repository's maps and event scripts, with an MCP server that exposes the same operations to an agent.

## Run

```bash
bun install
bun run dev      # Vite dev UI plus the local server
bun run start    # production build served by the local server
```

The server prints its URL. It listens on `127.0.0.1` only, starts at port 3000 and takes the next free port (`--port` picks another start). `--root` points it at a different checkout; by default it walks up from this directory to the repository root.

Building and running the game uses `make` in the repository root. `MAP_BUILDER_EMULATOR` (default `mgba-qt`) and `MAP_BUILDER_ROM` (default `pokeemerald.gba`) set what **Build and run** launches.

## Pages

- `/?map=<Name>`: the map editor. Tile tools (pencil, rectangle, fill, eyedropper, multi-tile stamps) paint metatiles, collision and elevation. Events are placed, moved, edited and deleted on the map. The inspector holds the metatile palette, event fields, map properties and resize. Menus cover new map, tilesets, remove map and new-game settings. `Ctrl+K` opens the command palette.
- `/script.html?map=<Name>`, `?label=<Label>` or `?path=<file>`: the script editor. Each labelled section is a node and each statement a row. Rows that jump or refer to another section have a port; drag it to a section, or focus the row and press `C`, to retarget it. Saving writes the whole file and refuses if the file changed on disk since it was opened.

Every map edit is saved as it is made and can be undone. Script edits are saved with `Ctrl+S`.

## Files it writes

- `data/maps/<Name>/map.json`, `data/maps/map_groups.json`, `data/layouts/layouts.json`, `data/layouts/<Name>/map.bin` and `border.bin`.
- `data/maps/<Name>/scripts.inc`, `data/scripts/*.inc`, `data/text/*.inc`, and the include list in `data/event_scripts.s`.
- `<script>.layout.json` next to a script file, holding the positions of nodes that were moved by hand.
- `include/new_game_config.h`, `src/new_game.c` and `src/overworld.c` for a custom new-game start.

Script files are parsed into a document that keeps every line, so a section that was not edited is written back byte for byte.

## MCP

```bash
bun run mcp
```

Register it with an MCP client as the command `bun` with the arguments `run` and the absolute path of `src/mcp/main.ts`. The file tools (maps, cells, events, properties, tilesets, resize, scripts, constants, new game, build) work without the editor running.

`editor_snapshot`, `editor_query` and `editor_act` drive the editor open in a browser through the running server. They take an optional `client` argument when more than one browser tab is connected.

## Layout

```text
src/project/      file formats and edits, independent of the server and the browser
src/operations/   the operation table shared by the HTTP API and the MCP server
src/server/       local server: API, file watcher, build runner, agent relay
src/mcp/          stdio MCP server
src/app/          browser code shared by both pages
src/map/          map editor page
src/script/       script editor page
src/ui/           styled wrappers over UI-SDK components
```

## Checks

```bash
bun test          # runs against the repository's own maps and scripts
bun run check
```
