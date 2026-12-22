"""Compiled-ROM checks for starter selection and the one-time house detour.

Uses the existing ARM harness; rendering and full scene timing are checked
separately in mGBA. Run with the same dependencies as test_permadeath.py.
"""
from test_permadeath import *

# Public species IDs: Weedle, Caterpie, Pikachu. Invalid selection falls back.
assert [call("GetStarterPokemon", i) for i in range(3)] == [13, 10, 25]
assert call("GetStarterPokemon", 3) == 13

# Public map IDs from the generated map table; don't duplicate group ordering.
map_ids = {}
for name, num, group in re.findall(
    r"(MAP_\w+)\s*=\s*\((\d+)\s*\|\s*\((\d+)\s*<<\s*8\)\)",
    Path("include/constants/map_groups.h").read_text(),
):
    map_ids[name] = (int(group), int(num))

flag = 0x2B
sb1, sb2 = 0x01010000, 0x01020000
put(syms["gSaveBlock1Ptr"], sb1)
put(syms["gSaveBlock2Ptr"], sb2)
town = map_ids["MAP_LITTLEROOT_TOWN"]
volcano = map_ids["MAP_VOLCANO_HOUSE"]
may = map_ids["MAP_LITTLEROOT_TOWN_MAYS_HOUSE_1F"]
brendan = map_ids["MAP_LITTLEROOT_TOWN_BRENDANS_HOUSE_1F"]


def source(where):
    u.mem_write(sb1 + 4, bytes(where))


def warp(where, warp_id=1):
    call("SetWarpDestination", *where, warp_id, 0xFFFFFFFF, 0xFFFFFFFF)
    return struct.unpack("<BBBxhh", u.mem_read(syms["sWarpDestination"], 8))


for gender, own, rival in [(0, brendan, may), (1, may, brendan)]:
    u.mem_write(sb2 + 8, bytes([gender]))
    call("FlagClear", flag)
    source(own)
    assert warp(town)[:2] == town
    assert call("FlagGet", flag) == 0
    source(rival)
    assert warp(town) == (*volcano, 255, 11, 11)
    assert call("FlagGet", flag) == 1
    source(volcano)
    assert warp(may)[:3] == (*rival, 1)
    source(rival)
    assert warp(town)[:2] == town

print("PASS: all starter choices; own house unaffected; rival-house volcano detour happens once and returns correctly for both player genders")
