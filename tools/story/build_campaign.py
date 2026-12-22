"""Compile the selected campaign without rewriting the old campaign's maps.

Story authoring lives in content/<package>. This compiler owns registration,
text bindings and generated engine inputs; runtime C only consumes the contract.
"""

import json, re, struct, sys
from pathlib import Path
from terrain import compile_terrain
from tile_neighbors import learn, violations
from map_composition import analyze as composition, compare as compare_composition, cohort

ROOT = Path(__file__).resolve().parents[2]


def read(path):
    return json.loads(path.read_text())


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    if not path.exists() or path.read_text() != text:
        path.write_text(text)


def dump(path, data):
    write(path, json.dumps(data, indent=2) + "\n")


package = read(ROOT / "content/campaign.json")["package"]
assert re.fullmatch("[a-z][a-z0-9_]*", package)
source = ROOT / "content" / package
config = read(source / "campaign.json")
namespace = config["namespace"]
assert re.fullmatch("[A-Z][A-Za-z0-9]*", namespace)
assert not config["legacy_intro"] and not config["follower"], (
    "Fresh packages cannot enable legacy campaign policy"
)
layouts = read(ROOT / "data/layouts/layouts.json")
groups = read(ROOT / "data/maps/map_groups.json")
assets = read(source / "prefabs.json")
model = learn()
maps = []
generated = []
composition_reference = read(ROOT / "tools/story/designs/vanilla-composition.json")
composition_reports = []
for path in sorted((source / "maps").glob("*.json")):
    if path.name.endswith((".terrain.json", ".layout.json")):
        continue
    m = read(path)
    name = path.stem
    maps.append(m)
    folder = ROOT / "data/layouts" / m["name"]
    terrain = source / "maps" / f"{name}.terrain.json"
    if terrain.exists():
        spec = read(terrain)
        blocks = compile_terrain(spec, assets)
        layout = dict(
            width=spec["width"],
            height=spec["height"],
            primary_tileset="gTileset_General",
            secondary_tileset="gTileset_Petalburg",
        )
        border = (source / "forest.border.bin").read_bytes()
    else:
        layout = read(source / "maps" / f"{name}.layout.json")
        raw = (source / "maps" / f"{name}.bin").read_bytes()
        blocks = list(struct.unpack("<" + "H" * (len(raw) // 2), raw))
        border = (source / "maps" / f"{name}.border.bin").read_bytes()
    layout.update(
        id=m["layout"],
        name=m["name"] + "_Layout",
        border_filepath=str(folder.relative_to(ROOT) / "border.bin"),
        blockdata_filepath=str(folder.relative_to(ROOT) / "map.bin"),
    )
    errors = violations(model, layout, blocks)
    if errors:
        raise ValueError(
            f"{name}: {len(errors)} unobserved tile edges: " + json.dumps(errors[:20])
        )
    if layout["primary_tileset"] == "gTileset_General" and cohort(m):
        report = composition(layout, blocks, m)
        report.update(compare_composition(composition_reference, m, report))
        report["map"] = m["name"]
        composition_reports.append(report)
        for warning in report["warnings"]:
            print(f"Composition review ({m['name']}): {warning}")
    generated.append((m, layout, blocks, border))
# Map order is an authored save ABI: append new maps, never alphabetize IDs.
order = config["map_order"]
assert len(order) == len(set(order)) and set(order) == {m["name"] for m in maps}
previous_order = groups.get("gMapGroup_" + namespace, [])
assert order[:len(previous_order)] == previous_order, (
    "Published map IDs are append-only; removing/reordering maps requires a new campaign identity"
)
maps.sort(key=lambda m: order.index(m["name"]))
generated.sort(key=lambda entry: order.index(entry[0]["name"]))
# Only own map IDs may appear in the campaign's graph.
ids = {m["id"] for m in maps}
for m in maps:
    for e in m["warp_events"]:
        assert e["dest_map"] in ids, f"Legacy/external warp in {m['name']}: {e}"
    for c in m.get("connections") or []:
        assert c["map"] in ids
    assert all(
        e["script"].startswith(namespace + "_")
        for key in ["object_events", "coord_events", "bg_events"]
        for e in m[key]
    )
# Narrative may use engine commands, but cannot reach maps/state in another story.
scripts = (source / "scripts.inc").read_text()
labels = set(re.findall(r"^(\w+)::?", scripts, re.M))
assert config["init_script"] in labels
for raw in scripts.splitlines():
    line = raw.strip().split("@", 1)[0].strip()
    if not line or line.endswith(":"):
        continue
    command = line.split()[0]
    if command in {"call", "goto", "map_script", "map_script_2"} or command.startswith(
        ("goto_if_", "call_if_")
    ):
        target = line.replace(",", " ").split()[-1]
        assert target in labels, f"External scene reference: {target}"
    assert command != ".include", (
        "Aggregate scenes inside the package, not external script includes"
    )

assert all(label.startswith(namespace + "_") for label in labels)
assert {
    token
    for token in re.findall(r"\bMAP_\w+", scripts)
    if not token.startswith("MAP_SCRIPT_")
} <= ids
owned_vars = {config["state_var"], config["identity_var"], config.get("checkpoint_var"), config.get("geometry_var")}
for token in set(re.findall(r"\bVAR_\w+", scripts)):
    assert (
        token in owned_vars
        or token.startswith(("VAR_0x800", "VAR_TEMP_"))
        or token in {"VAR_RESULT", "VAR_FACING", "VAR_LAST_TALKED"}
    ), f"Foreign quest state: {token}"
for token in set(re.findall(r"\bFLAG_\w+", scripts)):
    assert token in config["flags"] or token.startswith("FLAG_SYS_"), (
        f"Foreign story flag: {token}"
    )
by_id = {m["id"]: m for m in maps}
assert config["entry"]["map"] in by_id
for m, l, b, _ in generated:
    w, h = l["width"], l["height"]
    assert len(b) == w * h
    assert m["name"] + "_MapScripts" in labels
    for key in ["object_events", "warp_events", "coord_events", "bg_events"]:
        for e in m[key]:
            x, y = e["x"], e["y"]
            assert 0 <= x < w and 0 <= y < h, (m["name"], e)
            if "script" in e:
                assert e["script"] in labels, e["script"]
            if key in ["object_events", "coord_events"]:
                assert not b[y * w + x] & 0xC00 or any(
                    warp["x"] == x and warp["y"] == y for warp in m["warp_events"]
                ), (m["name"], "event on solid tile", e)
            if key == "warp_events":
                assert (
                    0
                    <= int(e["dest_warp_id"])
                    < len(by_id[e["dest_map"]]["warp_events"])
                )
    if m["id"] == config["entry"]["map"]:
        x, y = config["entry"]["x"], config["entry"]["y"]
        assert 0 <= x < w and 0 <= y < h and not b[y * w + x] & 0xC00
for map_id, (x, y) in config.get("safe_resume", {}).items():
    assert map_id in ids
    m, l, b, _ = next(row for row in generated if row[0]["id"] == map_id)
    assert 0 <= x < l["width"] and 0 <= y < l["height"]
    assert not b[y*l["width"]+x] & 0xC00 and b[y*l["width"]+x] >> 12 == 3
    assert all((x, y) != (e["x"], e["y"]) for key in ["object_events", "warp_events", "coord_events"] for e in m[key])
# Measure the actual ROM font rather than guessing character counts.
font = (
    (ROOT / "src/fonts.c")
    .read_text()
    .split("gFontNormalLatinGlyphWidths[] = {", 1)[1]
    .split("};", 1)[0]
)
widths = [int(n) for n in re.findall(r"\d+", font)]
chars = {
    m[1]: int(m[2], 16)
    for m in re.finditer(
        r"^'(.)'\s*=\s*([0-9A-F]{2})\s*$", (ROOT / "charmap.txt").read_text(), re.M
    )
}
chars["'"] = 0xB4
for text in re.findall(r'\.string "(.*)"', scripts):
    assert text.endswith("$"), text
    for line in re.split(r"\\[npl]", text[:-1]):
        line = re.sub(r"\{STR_VAR_\d\}", "W" * 10, line)
        line = re.sub(r"\{PLAYER\}", "W" * 7, line)
        assert sum(widths[chars[ch]] for ch in line) <= 208, (
            "Dialogue too wide: " + line
        )
encounters = read(source / "encounters.json")
assert all(e["map"] in ids for e in encounters)
if "--check" in sys.argv:
    print(
        f"{package}: validated {len(maps)} maps, scene/state isolation, event geometry and dialogue; no files written"
    )
    sys.exit(0)

# Validate art and graph before generating any engine inputs.
dump(ROOT / "content/generated/composition.json", composition_reports)
for m, l, blocks, border in generated:
    folder = ROOT / "data/layouts" / m["name"]
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "map.bin").write_bytes(struct.pack("<" + "H" * len(blocks), *blocks))
    (folder / "border.bin").write_bytes(border)
    index = next((i for i, old in enumerate(layouts["layouts"]) if old["id"] == l["id"]), None)
    if index is None:
        layouts["layouts"].append(l)
    else:
        layouts["layouts"][index] = l
    dump(ROOT / "data/maps" / m["name"] / "map.json", m)
group = "gMapGroup_" + namespace
if group not in groups["group_order"]:
    groups["group_order"].append(group)
groups[group] = [m["name"] for m in maps]
dump(ROOT / "data/layouts/layouts.json", layouts)
dump(ROOT / "data/maps/map_groups.json", groups)
sections = read(ROOT / "src/data/region_map/region_map_sections.json")
for region in config["regions"]:
    index = next((i for i, old in enumerate(sections["map_sections"]) if old["id"] == region["id"]), None)
    if index is None:
        sections["map_sections"].append(region)
    else:
        sections["map_sections"][index] = region
dump(ROOT / "src/data/region_map/region_map_sections.json", sections)
wild = read(ROOT / "src/data/wild_encounters.json")
world = next(
    g for g in wild["wild_encounter_groups"] if g["label"] == "gWildMonHeaders"
)
world["encounters"] = [
    e for e in world["encounters"] if e["map"] not in ids
] + encounters
dump(ROOT / "src/data/wild_encounters.json", wild)


# C-owned messages are bindings into the same authored content, not C literals.
def cstr(text):
    return json.dumps(text, ensure_ascii=False)


profile = config["profile"]
names = {
    "title": "ProfileTitle",
    "first": "ProfileFirst",
    "second": "ProfileSecond",
    "default_name": "DefaultName",
    "wrong_save": "WrongSave",
}
header = "#ifndef GUARD_CAMPAIGN_DATA_H\n#define GUARD_CAMPAIGN_DATA_H\n"
body = "// Generated by tools/story/build_campaign.py. Edit content instead.\n"
for key, symbol in names.items():
    header += f"extern const u8 gStoryText_{symbol}[];\n"
    body += f"const u8 gStoryText_{symbol}[] = _({cstr(profile[key])});\n"
for symbol, text in read(ROOT / "content/legacy/text.json").items():
    header += f"extern const u8 {symbol}[];\n"
    body += f"const u8 {symbol}[] = _({cstr(text)});\n"
header += "#endif\n"
write(ROOT / "include/campaign_data.h", header)
write(ROOT / "include/campaign_rules.h",
      "// Generated from the selected campaign.\n#ifndef GUARD_CAMPAIGN_RULES_H\n"
      "#define GUARD_CAMPAIGN_RULES_H\n#define CAMPAIGN_PRANK_MECHANICS "
      + str(int(config.get("prank_mechanics", True))) + "\n#endif\n")

entry = config["entry"]
resume_points = config.get("safe_resume", {})
if resume_points:
    body += "static const struct StoryResumePoint sStoryResumePoints[] = {\n"
    for map_id, (x, y) in resume_points.items():
        body += f" {{MAP_GROUP({map_id}), MAP_NUM({map_id}), {x}, {y}}},\n"
    body += "};\n"
resume_pointer = "sStoryResumePoints" if resume_points else "NULL"
body += f"extern const u8 {config['init_script']}[];\nconst struct StoryDefinition gStoryDefinition = {{\n .id = {config['id']}, .identityVar = {config['identity_var']}, .checkpointVar = {config.get('checkpoint_var', '0')},\n .geometryVar = {config.get('geometry_var', '0')}, .geometryRevision = {config.get('geometry_revision', 0)},\n .mapGroup = MAP_GROUP({entry['map']}), .mapNum = MAP_NUM({entry['map']}),\n .x = {entry['x']}, .y = {entry['y']},\n .legacyIntro = FALSE, .followerEnabled = NULL, .resolveWarp = NULL,\n .initScript = {config['init_script']},\n .resumePoints = {resume_pointer}, .resumePointCount = {len(resume_points)},\n}};\n"
write(ROOT / "content/generated/campaign.inc", body)
write(
    ROOT / "content/generated/scripts.inc",
    "@ Generated campaign scripts\n"
    + "\n".join((folder / "scripts.inc").read_text()
                for folder in sorted((ROOT / "content").iterdir())
                if folder != source and (folder / "campaign.json").exists()
                and (folder / "scripts.inc").exists())
    + "\n" + (source / "scripts.inc").read_text(),
)
write(
    ROOT / "content/generated/campaign.mk",
    "# Generated campaign dependency index\nCAMPAIGN_PACKAGE := "
    + package
    + "\nCAMPAIGN_NAMESPACE := " + namespace
    + "\n# Inputs: "
    + str(
        max(
            p.stat().st_mtime_ns
            for p in [
                *source.rglob("*"),
                ROOT / "content/campaign.json",
                ROOT / "content/legacy/text.json",
                Path(__file__),
                ROOT / "tools/story/terrain.py",
                ROOT / "tools/story/tile_neighbors.py",
            ]
            if p.is_file()
        )
    )
    + "\n",
)
print(
    f"{package}: {len(maps)} independent maps, no external warps, all tile edges observed in vanilla art"
)
