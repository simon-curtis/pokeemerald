# Campaign content

The active campaign is **Low Water**, a serious survival opening. Its content
lives in content/lowwater. Returns is archived and is not connected to it.
Choose NEW GAME: campaign identity 2 deliberately rejects Returns saves.

Low Water preserves permanent death, room Soulbond, first-species/one-wild-catch
rules and stat/matchup improvements. Its generated campaign_rules.h disables
prank Potions, dynamite and infections and selects ordinary item terminology.
The same engine can still build Returns with prank rules enabled.

Validate with build_campaign.py --check, make prove-campaign, the compiled
ARM test_lowwater_rules.py, test_soulbond.py, test_linked_deaths.py and test_qol.py.
The native runner accepts --source tools/test_lowwater_runtime.c; run choices
0, 1 and 2 for Treecko, Torchic and Mudkip. It tests the real opening, clinic,
shelter encounter, return/report, save/reload and rejection of Returns identity.

Bend path definitions now live in each campaign.json proof_routes. The proof
runner reads the selected package; certificate folders use its namespace.
Archived scripts remain linked to archived maps but cannot be called from the
active package, whose map/scene/state isolation is checked by the compiler.

## Archived Returns authoring notes

`campaign.json` selects the active package. `returns/` contains the isolated Hushwell opening:
Hushwell, Lost Property, the Store and Exit Road. Start a **NEW GAME** to play it.
Old saves are rejected by Continue; they are not automatically erased.

## Boundary

- `src/story.c` and `include/story.h` expose a small runtime contract: entry map,
  initialization script, save identity, optional follower and warp policies.
- `src/main_menu.c` supplies an appearance/name flow. Its campaign-facing words
  come from the selected package's profile catalogue, not C string literals.
- `content/<package>/campaign.json` owns identity, entry, state allocation,
  regions and profile copy. `scripts.inc` owns scenes, dialogue and progression.
- `maps/*.json` owns map events; `*.terrain.json` describes intentionally placed
  outdoor shapes and building prefabs. Interior binary layouts and prefab blocks
  reuse existing artwork. `encounters.json` owns the wild encounter tables.
- `content/generated/` and the `Returns_*` files under `data/maps` and
  `data/layouts` are compiler outputs. Edit the package, not these outputs.
- `content/legacy/` holds the old warp policy and extracted C narrative strings.
  `src/story_legacy.c` keeps old special symbols linkable. The old maps/scripts
  remain compiled for now, but Returns has no connection or warp to them and
  does not run their initialization or professor introduction. This is content
  isolation, not a ROM-size purge of the old campaign.

The engine retains battles, menus, saves, Soulbond, permadeath and multiplayer.
New story events do not require map-specific changes to those systems. Optional
C policies belong in a content adapter and are registered in the definition;
Returns uses none.

## Author another chapter

1. Add maps under the selected package, using its namespace and existing tilesets.
2. Add the corresponding `<MapName>_MapScripts` label and event scripts.
3. Connect them explicitly through package-local warps. Add encounters if needed.
4. Keep persistent story state within the package's declared allocation. Returns
   uses `VAR_UNUSED_0x40FA` for stages 0–8, `VAR_UNUSED_0x40FB` for save identity,
   and `FLAG_UNUSED_0x1DE` for the opened exit. Reserve additional state before
   extending the compiler's allowed allocation; never borrow a vanilla quest var.
5. Run `make -j8`. The included dependency index regenerates content and restarts
   Make before discovering new map directories. No manual registration is needed.

The compiler checks every tile edge against immutable vanilla samples, script
namespace and map boundaries, state ownership, event bounds/collision, warp
indices and actual font widths. This is a conservative art check, not a proof
of gameplay: it cannot infer every metatile behavior or scripted route.

## Playtest

```sh
python tools/story/build_campaign.py --check
uv run --with pillow python tools/story/map_workshop.py render Returns_Hushwell /tmp/hushwell.png
uv run --with pyelftools python tools/test_campaign_runtime.py --mgba-root /path/to/mgba --choice 0
```

Repeat choices 1 and 2 for Marill and Poochyena (choice 1 also uses the second
appearance). The native test starts at the real title, chooses a name, walks
between buildings, checks the closed exit, takes exactly one partner, wins the
parcel battle, opens the exit and returns. It saves through the game's menu and
reloads, then deliberately changes the campaign identity to test rejection.
`CAMPAIGN_CAPTURE=/tmp/returns` saves screenshots;
`WEB_SAVE_FIXTURE=/tmp/returns.sav` exports the valid Chapter 1 battery save before
that deliberate mismatch. It does not inject quest progress or a prepared party.

Chapter 2 now continues from Exit Road through the address office to Absentia.
Champion progression is not yet authored in this campaign.

## Bend proofs

`make prove-campaign` invokes the installed Bend proof kernel (`--verdict`) for
saved certificates under `tools/story/bend/certificates/Returns`. Thirteen concrete
path witnesses cover town approaches, all three partners, the parcel and the
road NPC, address office, rest stop, postcode and city resident. A separate Bend model proves the entry, exported warp/connection
edges and explicit script destinations belong to the selected map set. The
model accepts a list, so adding a map does not require changing its predicate.

Python reads ROM map inputs and finds witnesses; Bend independently checks the
exported cell/step and membership laws. Input and certificate hashes prevent
stale evidence from being accepted. Negative checks bypass those hashes and
confirm that the kernel rejects a wall in a path and a vanilla-map destination.
These proofs do not verify the exporter, runtime C, moving NPCs or script
semantics; native gameplay tests remain required.

After intentionally changing maps, export fresh evidence into a new folder:

```sh
uv run --with pillow python tools/story/prove_campaign.py --output /tmp/returns-new-proofs
```

Review the witnesses/model scope before replacing the saved certificates. Update
`ROUTES` when a new chapter adds required destinations.

## Chapter 2 and save compatibility

The address office is northeast of Exit Road. Ask the registrar about Absentia,
recover the postcode from the Whismur encounter east of the path, and return it
to unlock travel. Stages 6/7/8 mean requested, recovered and registered. The city
has a southern return path. Roadside rest uses the engine's living-only heal;
it cannot revive corpses. The authored story currently ends at Absentia.

Append new map names to campaign.json map_order. This is the saved map-ID order:
never insert, remove or reorder existing entries. Layout and region registrations
update in place. Published Chapter 1 Returns saves retain their map references.

The native test covers both quests, pre-request gating, repeat interactions,
rest, return travel, old-NPC quest rollback prevention and save/reload.
CAMPAIGN_OLD_SAVE=/path/to/chapter1.sav runs a separate compatibility check;
the fixture is loaded temporarily and is not overwritten.

## Room story checkpoints

Low Water gates departure from Haven (1) and Mara's patrol briefing (2).
The checkpoint special records arrival in the campaign-owned 0x40F9 variable;
it never advances the story on behalf of another player. Solo play passes.
Mailbox version 3 appends campaign/reached and room/released/run fields, leaving
the existing position and Soulbond offsets unchanged.

Room grants are monotonic and require every member's reported arrival. Offline
members remain on the roster; explicit Leave removes them. Grants and arrival
records persist across server restarts. A late arrival does not close a released
gate. A new run must use a new room, as with Soulbond. Revisit the checkpoint
character after the room reports ready. Older completed Low Water saves register
the briefing checkpoint on entering Haven.

Validation: test_lowwater_runtime.c tests both closed gates, a wrong-run grant,
valid grants, return travel and save/reload; test-server.ts covers the real
WebSocket membership/reconnect/restart/leave lifecycle and bridge wire fields.


## Spatial composition and map revisions

`tools/story/map_composition.py` complements the strict adjacent-tile checker.
Its reference file is learned from 43 outdoor land maps in immutable vanilla
commit `731ad5bfd6e6f265508d0efcca0ba42f9dcf5881`, with settlements and routes
compared separately. Each map contributes one measurement (large maps do not
swamp the reference). Predominantly water maps and interiors are excluded.

The General-tileset taxonomy measures bare grass-ground (IDs 1/2), the existing
pale walking-path tiles, forest trees and encounter grass. Other terrain is a
visual feature, not automatically a building. These are limited design proxies;
compare biome and tileset as well as the reported ranges when reviewing a map.

Measurements include:
- Clearance from solid/raised terrain, independently of decorative flowers.
- Distance to visible features and longest uninterrupted bare-ground runs.
- Bare-ground coverage in 15x10-metatile GBA-sized views.
- Walking distance from exterior door approaches to marked paths, including
  unreachable approaches; this is collision/elevation geometry, not script AI.
- Same-feature relationships 2, 4 and 8 tiles away, with vanilla distributions.

The compiler prints advisory outliers and writes coordinates, reference map
names and distributions to `content/generated/composition.json`. These warnings
are not build failures or an aesthetic score. They do not replace intentional
layout, rendering, runtime playthroughs, tile-edge validation or Bend proofs.
For example, Haven deliberately keeps its broad meeting space and one long
one-tile grass margin below the southern path; its remaining warnings are
retained for review rather than hidden by changing thresholds.

```sh
python tools/story/map_composition.py learn /tmp/vanilla-composition.json
python tools/story/map_composition.py inspect /tmp/vanilla-composition.json Lowwater_Haven --output /tmp/haven-composition.json
python tools/story/test_map_composition.py
```

The first composition pass connects Haven's approaches, places groves around
smaller spaces, and gives North Track a marked trail with off-path encounter
pockets. Doors, NPCs and story triggers retain their coordinates. Haven gains
two southern rows for a complete path edge and forest buffer. Before/after
measurements and renders are in `tools/story/designs/lowwater-composition/`.

When changing published terrain, increment the package `geometry_revision`.
`geometry_var` owns a campaign save variable (Low Water uses 0x40F8).
On Continue, a revision mismatch discards Emerald's saved nearby-tile cache.
Package `safe_resume` points handle blocked/out-of-bounds positions through a
normal map warp, preserving party and quest state and rebuilding objects/camera.
Valid occupied positions stay unchanged. This dry-land recovery is opt-in per
map; do not use it for surfing/elevation puzzles without extending the model.
The compiler validates recovery cells and excludes NPCs, warps and triggers.
The native test exercises stale tile-cache removal and relocation from a former
clearing, as well as the unchanged story and multiplayer gates. It caught the
vanilla byte-count/element-count overread in `SavedMapViewIsEmpty`; that loop
now stays inside the array even without the optional UBFIX define.


## Visual review pass (geometry revision 2)

Reviewed all five maps as rendered places and inspected native-camera views at
station, clinic, trail bend and shelter. The outdoor revision gives the station
an existing lab exterior, the clinic an existing medical exterior, and retains
the checkpoint house. Dirt streets distinguish Haven from the worn woodland
track. The trail now bends between groves, encounter grass has less uniform
patches, and unmotivated flower strips have been removed. Building signs are
readable, with labels matching their actual function. Door/NPC coordinates and
story gates are preserved; the existing map-revision migration handles saves.

`tools/story/designs/lowwater-human-review/review.json` records the critique,
including unresolved issues. The clinic and shelter interiors are still the
same domestic layout; the water still reads as an ornamental pond rather than
evidence of a flood. These need deliberate content design, not density scoring.
Native camera captures are kept alongside the review. This is an outdoor
readability pass, not an approval of the entire setting as finished.

The adjacency learner now shares observations only for General metatiles whose
eight graphic entries all use primary tile indices (<512) and primary palette
indices (<6). These render identically across secondary building sets. This
admits a vanilla dirt-path corner without borrowing incompatible building art.
Secondary-dependent pairs remain scoped to their exact tileset bank. A regression
checks both the shared path corner and a Rustboro building pair that must remain
invalid in Petalburg. Shape/edge checks and runtime traversal remain required.


## Compact town centre (geometry revision 3)

Station and clinic doors move from x=10/28 to x=14/23 on row 26, bringing both
facades into the player's central camera view. Mara remains at 18,26 and the
arrival point remains 18,27. The isolated path stub to Mara is removed. Two
enterable homes form a western residential area; WestHouse and Lodging are
appended to map_order, preserving existing map IDs and the first three Haven
warp indices. Interior returns, signs, NPCs and proof endpoints are updated.

Geometry migration now reloads map object templates on revision changes even
when a valid player position can be preserved. Positions covered by buildings
or newly placed NPCs recover to the authored safe point. The native playthrough
covers the relocated services, both residential door/return pairs, shared gates,
revision-2 scenery cleanup and relocation from the new clinic footprint.
`tools/story/designs/lowwater-compact-centre/player-view.png` records the actual
emulator view, rather than judging town density from a full-map thumbnail.
