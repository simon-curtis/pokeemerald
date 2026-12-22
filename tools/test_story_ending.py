"""Run with uv --with unicorn --with pyelftools; requires --mgba-root."""
import argparse
from pathlib import Path
import re
import subprocess
import tempfile

from elftools.elf.elffile import ELFFile

parser = argparse.ArgumentParser(description="Native Hall of Fame and credits smoke test")
parser.add_argument("--mgba-root", required=True, type=Path)
parser.add_argument("--champion", action="store_true", help="Start before Wallace with a strong synthetic party")
parser.add_argument("--elite", choices=['sidney', 'phoebe', 'glacia', 'drake'], help="Verify an Elite Four battle and its opened exit with a prepared party")
parser.add_argument("--league", action="store_true", help="Walk from the League guards through all five battles and credits, without party resets")
args = parser.parse_args()
if sum([args.champion, bool(args.elite), args.league]) > 1:
    parser.error('--champion, --elite and --league are mutually exclusive')
elite_index = ['sidney', 'phoebe', 'glacia', 'drake'].index(args.elite) if args.elite else -1
battle_start = bool(args.champion or args.elite or args.league)
root = Path(__file__).resolve().parent.parent
mgba = args.mgba_root.resolve()
source = root / "tools/test_story_ending.c"
required = set(re.findall(r"\bS_(\w+)", source.read_text()))
with (root / "pokeemerald.elf").open("rb") as f:
    symbols = {
        s.name: s["st_value"]
        for s in ELFFile(f).get_section_by_name(".symtab").iter_symbols()
        if s.name in required
    }
assert required <= symbols.keys(), required - symbols.keys()
# Generate a valid party with the ROM's own CreateMon, using only the ARM harness setup.
ns = {}
harness = (root / "tools/test_permadeath.py").read_text()
exec(harness[:harness.index('p = syms["gPlayerParty"]')], ns)
party = ns['syms']['gPlayerParty']
ns['call']('CreateMon', party, 150 if battle_start else 25, 100 if battle_start else 50, 31, 1, 1234, 1, 5678)
if args.champion:
    ns['call']('SetMonMoveSlot', party, 94, 0)
if args.elite:
    ns['call']('SetMonMoveSlot', party, [57, 247, 85, 58][elite_index], 0)
if args.league:
    for slot, move in enumerate([94, 57, 85, 58]):
        ns['call']('SetMonMoveSlot', party, move, slot)
    for field in ['HP_EV', 'SPATK_EV']:
        ns['setv'](party, field, 252)
    ns['setv'](party, 'HELD_ITEM', ns['items']['ITEM_LEFTOVERS'])
    ns['call']('CalculateMonStats', party)
    ns['setv'](party, 'HP', ns['get'](party, 'MAX_HP'))
party_bytes = bytes(ns['u'].mem_read(party, 600))
map_header = (root / 'include/constants/map_groups.h').read_text()
map_name = 'CHAMPIONS_ROOM' if args.champion else 'HALL_OF_FAME'
if args.elite:
    map_name = args.elite.upper() + 'S_ROOM'
if args.league:
    map_name = 'POKEMON_LEAGUE_1F'
m = re.search(r'MAP_EVER_GRANDE_CITY_' + map_name + r'\s*=\s*\((\d+)\s*\|\s*\((\d+)\s*<<', map_header)
assert m
flags = (root / 'include/constants/flags.h').read_text()
game_clear = 0x864  # Public FLAG_SYS_GAME_CLEAR: SYSTEM_FLAGS (0x860) + 4.
with tempfile.TemporaryDirectory(prefix="story-ending-test-") as temp:
    temp = Path(temp)
    (temp / "follower_test_symbols.h").write_text(
        "\n".join(f"#define S_{name} 0x{value:x}" for name, value in symbols.items())
    )
    with (temp / 'follower_test_symbols.h').open('a') as header:
        header.write(f'\n#define ENDING_MAP_NUM {m[1]}\n#define ENDING_MAP_GROUP {m[2]}\n#define GAME_CLEAR_FLAG {game_clear}\n#define START_CHAMPION {int(battle_start)}\n')
    with (temp / 'follower_test_symbols.h').open('a') as header:
        header.write(f'\n#define START_LEAGUE {int(args.league)}\n')
        for room in ['POKEMON_LEAGUE_1F', 'SIDNEYS_ROOM', 'PHOEBES_ROOM', 'GLACIAS_ROOM', 'DRAKES_ROOM', 'CHAMPIONS_ROOM', 'HALL1', 'HALL2', 'HALL3', 'HALL4', 'HALL5']:
            room_id = re.search(r'MAP_EVER_GRANDE_CITY_' + room + r'\s*=\s*\((\d+)\s*\|\s*\((\d+)\s*<<', map_header)
            assert room_id
            header.write(f'#define LEAGUE_{room} ({room_id[1]} | ({room_id[2]} << 8))\n')
        header.write(f'\n#define START_ELITE {int(bool(args.elite))}\n#define ELITE_INDEX {elite_index}\n')
        if args.elite:
            next_map = re.search(r'MAP_EVER_GRANDE_CITY_HALL' + str(elite_index + 1) + r'\s*=\s*\((\d+)\s*\|\s*\((\d+)\s*<<', map_header)
            assert next_map
            header.write(f'#define NEXT_MAP_NUM {next_map[1]}\n#define NEXT_MAP_GROUP {next_map[2]}\n')
    (temp / 'party.bin').write_bytes(party_bytes)
    import shutil
    shutil.copyfile(root / 'pokeemerald.gba', temp / 'ending.gba')
    executable = temp / "test"
    subprocess.run(
        [
            "cc", f"-I{mgba / 'include'}", f"-I{mgba / 'build'}", f"-I{temp}",
            str(source), f"-L{mgba / 'build'}", f"-Wl,-rpath,{mgba / 'build'}",
            "-lmgba", "-o", str(executable),
        ],
        check=True,
    )
    subprocess.run([str(executable), str(temp / "ending.gba"), str(temp / "party.bin")], check=True)
