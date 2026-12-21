# Map builder

A browser editor for this repository's maps and event scripts, with an MCP server that exposes the same operations to an agent.

## Run

```bash
bun install
bun run dev      # Vite dev UI plus the local server
bun run start    # production build served by the local server
```

The server prints its URL. It listens on `127.0.0.1` only, starts at port 3000 and takes the next free port (`--port` picks another start). `--root` points it at a different checkout; by default it walks up from this directory to the repository root.

Building the game uses `make` in the repository root. **Download** builds it and saves the ROM as `pokeemerald.gba` for an emulator of your own. **Play** builds it and opens `/play.html`, which runs the ROM in the browser with mGBA compiled to WebAssembly, so no emulator is installed anywhere. The switch beside **Play** makes **Build** and **Play** skip the intro: the game boots straight into its save, or into a new game as a boy named PLAYER when there is none (`make SKIP_INTRO=1`). **Download** always keeps the intro. `MAP_BUILDER_ROM` (default `pokeemerald.gba`) names the ROM file.

## Hosting

```bash
bun run account set <name>    # asks for the password; `remove <name>` and `list` are the other commands
bun run build
bun src/server/main.ts --public-origin https://editor.example --port 3000
```

With `--public-origin` the server is meant to sit behind a reverse proxy or tunnel that forwards that hostname to its loopback port. Every page and API call then needs a signed-in account: visitors without a session are sent to `/login.html`, and **Sign out** is in the Map menu. Requests are accepted only for that hostname and from that origin; loopback requests still work for the MCP server, which authenticates with the token in the announcement file.

Accounts live in `~/.config/map-builder/accounts.json` (`--accounts` picks another file) as password hashes, and the file is read on every sign-in, so adding an account needs no restart. Five wrong passwords lock an account for fifteen minutes. Sessions last thirty days and are kept in `sessions.json` beside the accounts file, as fingerprints of their tokens, so a restart signs no one out.

With `--supervised`, an engine update that changes the editor installs its packages, rebuilds the pages and exits, for a supervisor (a systemd unit with `Restart=always`) to start the new version; open editors reload when it is back.

## Pages

- `/?map=<Name>`: the map editor, which works in one of four modes (`1` to `4`):
  - **Tiles** paints metatiles from the palette with the pencil, rectangle, fill and multi-tile stamps. A painted tile takes its usual movement with it: the collision and level it most often has in the original game's maps, or walkable ground for a tile those maps never use. With **On ground** switched on above the palette, a tile that draws something over a ground backdrop, such as the top of a roof over grass, is redrawn on whatever ground it is painted over: the editor takes what the tile draws over its backdrop, puts the covered tile's ground beneath it, and adds the result to the map's secondary tileset unless that tile already exists. `combined.json` beside the tileset's `metatiles.bin` records which two tiles each added tile came from, and an added tile takes the usual movement of the tile it was made from. Tiles whose backdrop is not walkable ground, and ground that itself needs both layers, are painted as they are. **Give every tile its usual movement** in the Map menu does the same for the whole map in one undo step.
  - **Movement** paints only where the player can walk, from named swatches (ground, blocked, water, stairs or ramp, raised, bridge, or any collision and level), and tints every cell that is not plain walkable ground.
  - **Characters** places object events from a grid of every sprite: pick one, then click a tile. A selected character shows its movement, script and trainer settings first, with the remaining fields under **More**.
  - **Events** places, moves, edits and deletes warps, triggers, weather, signs, hidden items and secret bases.

  Characters and Events each fade the other's markers, and clicking a faded one switches to its mode.

  Map properties and resize are under **Map settings and size** in the Map menu, which also covers new map, tilesets, remove map, new-game settings and projects. `Ctrl+K` opens the command palette.

- `/play.html`: the game. **Play** in the map editor opens it in a window that floats over the editor and can be dragged, resized and opened in a tab; click the game to give it the keyboard. It waits for a running build, loads the built ROM and keeps save games in the browser until the ROM changes: a save from another build holds that build's characters and map, so a different ROM starts without one. `?build` starts a build first. `W` `A` `S` `D` move, `O` is A, `K` is B, `V` is Select, `B` is Start, `Q` and `P` are L and R, and holding `Shift` runs the game at double speed.
- `/script.html?map=<Name>`, `?label=<Label>` or `?path=<file>`: the script editor, with two views of the same file. **Steps** shows one script as wired steps that run from top to bottom, branching out like a tree: it starts at a red card named after what sets it off (talking to a character, reading a sign, stepping on a spot) and every command is a card. Drag from the dot under a card and let go on empty space to search for what happens next, or let go on another card to wire the two together, loops included. A question has a Yes and a No dot. Words are typed as plain text on the card or in the details panel, which wraps them to the text box and shows each box as the game will; a blank line starts a new box. Right-click empty space for a loose step, `Alt`-click a dot to unwire it, and `Delete` removes the selected steps. Holding the player still and ending the script are written for you. A script that runs on into another script or into data opens in **Advanced**, where each labelled section is a node and each statement a row; rows that jump or refer to another section have a port to drag to a section, or focus the row and press `C`. Saving writes the whole file and refuses if the file changed on disk since it was opened.

Every map edit is saved as it is made and can be undone. Script edits are saved with `Ctrl+S`.

With the Select tool, double-click a building to select all of it (walls, door and walk-behind roof), then drag the selection, or press `Alt` with an arrow key, to move it. The tiles go with their movement and with every character, warp, trigger and sign standing on them, and the place they left is filled with the ground found around it. Each cell first takes the nearest walkable tile bordering the selection, ignoring tiles that border it only once. Where that would put two tiles together that the original game's maps never put together, such as grass straight against a path, the fill searches for the cheapest set of tiles those maps do allow side by side, which draws the edge and corner tiles between the two kinds of ground. The same search runs on the walkable ground within two tiles of where the selection lands, so a building set down on a path gets the ground and edges the original maps put around it, and on edge tiles left pointing at where it stood. The editor remembers what a moved selection covered or redrew on arrival, and which events were already standing there, until the map is reloaded. When that same selection moves on it puts that ground back, unless those cells have been painted since, and leaves those events where they are. A selection cannot be set down on blocked or walk-behind tiles outside itself, other than the kinds of tile already touching it (so a cave mouth can slide along its cliff): it turns red over them and returns to where it was. A tile counts as blocked when the cell is, or when the tile usually is in the original maps. A selection that sits mostly inside solid tiles, like that cave mouth, is closed behind with the wall that runs past it instead of with ground. A move is one undo step. `Delete` or `Backspace` clears a selection the same way, filling it from the ground or wall around it.

## Working together

Everyone signed in to the same server edits the same project at once.

- **Who is here:** the map toolbar shows an avatar for each other editor; pressing one opens the map they are on. The map list marks maps others have open, and on a shared map each person's cell is outlined with their name.
- **Live edits:** painting, placing or changing characters and events, and map settings reach the other editors of that map as they happen, with no reload. Any other change to a file an editor has open reloads it there.
- **Undo is your own:** undo and redo step through your edits only. Undoing a paint leaves alone any cell someone else has painted since.
- **Events and settings are whole values:** two people changing the same map's events or settings in the same moment end with the later change, and undoing an events edit puts back the list as you had it.

The browser reports its page, map, mode and cell with `POST /api/presence`, and the event stream at `/api/events?client=<id>` carries `presence` (everyone connected) and `edit` (an operation another editor ran) beside `change` and `build`.

## Projects

A project is a blank game on its own branch `game/<name>`, checked out as a worktree next to the main checkout (`<checkout>.<name>`). **New project** in the Map menu creates one from the last commit of the tree the editor is open on, and refuses while that tree has uncommitted changes. Worktrees are made with [worktrunk](https://github.com/max-sixty/worktrunk) (`wt`), which has to be on the `PATH`.

A blank project has:

- One map, in the group `gMapGroup_World`, where a new game starts. No other maps, map scripts, trainers, wild encounters, region map entries or story flags.
- The whole engine: species, moves, items, tilesets, graphics, audio and battle code. It builds with `make` like the tree it came from.
- Engine slots for the names the engine code still uses. `include/constants/engine_map_slots.h` keeps each such map constant in a group that holds no maps, `data/scripts/engine_slots.inc` holds an empty script or string for each such label, and the layouts those names need share `data/layouts/EngineSlot/`. A warp to a slot lands on the first map of `gMapGroup_World`. That map cannot be removed, and `gMapGroup_EngineReserved` stays empty.
- The shared script files the engine code reaches, plus the nurse and mart clerk scripts for maps to call.

**Open project** lists the projects and opens one. The server edits one tree, so opening starts a second server for that project's folder on the next free port, or finds the one already running, and the browser moves to it. Those servers stop when the server that started them stops.

A checkout that follows a branch on a remote (its upstream) is treated as following that engine. When the branch gains commits, **Update engine** appears in the map toolbar and fast-forwards the checkout to them; unsaved map and script edits in other files stay as they are. It refuses when the checkout has commits the engine does not, or when a new commit touches a file with unsaved edits. A commit that changes the editor needs the server restarted to take effect, which a supervised server does itself (see Hosting).

## Files it writes

- `data/maps/<Name>/map.json`, `data/maps/map_groups.json`, `data/layouts/layouts.json`, `data/layouts/<Name>/map.bin` and `border.bin`.
- `data/maps/<Name>/scripts.inc`, `data/scripts/*.inc`, `data/text/*.inc`, and the include list in `data/event_scripts.s`.
- `<script>.layout.json` next to a script file, holding the positions of nodes that were moved by hand.
- `include/new_game_config.h`, `src/new_game.c` and `src/overworld.c` for a custom new-game start.
- `.map-builder/server.json` in this directory of the tree being edited: the address and token of the running server, read by the MCP server.

A place is an event of a map, kept in the optional `places` list of `map.json` as a `place_id`, a `name`, `x` and `y`. The Events tab places, renames, drags and deletes them like any other event, and they move with a building they stand in. The build writes each one to `include/constants/map_event_ids.h` as `#define <place_id> x, y`, so scripts that use a place follow it when it moves; a script that uses a deleted place does not build, and its Move step shows the place as missing.

Script files are parsed into a document that keeps every line, so a section that was not edited is written back byte for byte. The Steps view reads the sections one script reaches as steps and wires, and on an edit writes those sections again from the wires: a step that several wires reach gets a label, a wire back to an earlier step becomes a `goto`, and steps no wire reaches are kept under `<Script>_Loose_<n>` labels. Text, movement and other scripts are left as they are. A **Move** step picks who moves (the player or a character on the map, by name and sprite) and holds one ordered list of moves: places to walk to, turns, steps, jumps and any other movement action, freely mixed, with a count for each run of the same move and a handle to reorder them. Adding one creates its `<Map>_Movement_<n>` section. **Walk to…** shows the map with its characters where the earlier moves leave them. The destination is a named place (`walk_to PLACE_<MAP>_<id>`), a character (`walk_to_object <id>`, wherever they stand by then) or a bare tile (`walk_to x, y`), and a tile can be named there to turn it into a place. When the movement reaches it, the engine finds a route of up to 64 steps from wherever the mover stands around walls, water, elevation mismatches and other characters. The mover stops next to a character, or next to a tile with something solid on it such as a door or a sign, and faces it. The movement ends there when no route exists. A wait that sits right beside the step it belongs to (`waitse` before a cry or fanfare; `waitmoncry`, `waitfanfare`, `waitse`, `waitmessage` or `waitmovement 0` straight after the step that started it; `doweather` after `setweather`; `dowildbattle` after `setwildbattle`; `waitstate` after `special` or a warp) is a Timing switch on that step. A wait one step later is the switch "Run alongside the next step" on the step that started it (a cry, fanfare, sound or movement). A wait anywhere else is a step of its own.

## MCP

```bash
bun run mcp
```

Register it with an MCP client as the command `bun` with the arguments `run` and the absolute path of `src/mcp/main.ts`. The file tools (maps, cells, events, properties, tilesets, resize, scripts, constants, new game, build, projects) work without the editor running. `create_project`, `list_projects` and `open_project` are the project tools, and `engine_status` and `update_engine` follow the engine branch; `--root` points the MCP server at a project's folder.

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
fixtures/engine/  a miniature engine tree the unit tests read
```

## Usual movement

`src/project/usual-movement.json` holds, for each tileset, the movement each of its metatiles usually has. `bun run movement-census <tree>` rebuilds it from a tree that still has the original maps, and prints how often those maps agree with it.

## Usual neighbors

`src/project/usual-neighbors.json` lists, for each tileset, every pair of metatiles the original maps place side by side or one above the other. `bun run neighbor-census <tree>` rebuilds it from a tree that still has the original maps.

## Checks

```bash
bun test          # unit tests on fixtures/engine, then the corpus check on this repository
bun run check
MAP_BUILDER_CORPUS=~/git/other-checkout bun run corpus
```

Unit tests read `fixtures/engine`, a few maps and scripts in the engine's file formats, so they give the same result in the engine tree and in a blank project. `src/corpus.test.ts` is the corpus check: it reads every map, layout, tileset and script file of a real tree, and in a tree that still has its world it also makes a blank copy and looks for names left undefined. It runs on the repository this directory is in, or on the checkout `MAP_BUILDER_CORPUS` names.
