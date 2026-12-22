"""Native mGBA story-event checks using the built ROM and real controller input.

Default: both genders' fresh town introduction, four doors and Route101 handoff.
Other scenarios are
selected by the mutually exclusive CLI options below. Only --new-game starts
at the actual title without checkpoint setup. Other modes use prepared parties
and/or map checkpoints; they do not prove connecting routes or game balance.

Run from the repository root:
    uv run --with unicorn --with pyelftools python tools/test_opening_runtime.py \
        --mgba-root /path/to/mgba [scenario option]
"""
import argparse
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
from elftools.elf.elffile import ELFFile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--mgba-root', required=True, type=Path)
parser.add_argument('--rescue', type=int, choices=[0,1,2], help='Test real starter selection/rescue (0 Flareon, 1 Leafeon, 2 Vaporeon), then direct Norman introduction without Wally')
parser.add_argument('--first-badge', action='store_true', help='Test Roxanne and Cut handoffs with a prepared level-25 Wingull')
parser.add_argument('--rescue-loss', action='store_true', help='Use a lethal Potion during starter rescue; require return to title')
parser.add_argument('--steven', action='store_true', help='Test partner selection, real battle, party restoration and Dive handoff')
parser.add_argument('--new-game', action='store_true', help='Start at title, enter a name, and reach the fresh town opening without checkpoint writes')
parser.add_argument('--gym', type=int, choices=range(2,9), help='Verify badge 2–8 battle/reward; badge 5 includes the escort and Surf handoff')
parser.add_argument('--early-story', action='store_true', help='Verify Museum delivery, Meteor Falls and Mt Chimney with shared party/event state')
parser.add_argument('--awakening', action='store_true', help='Verify Mt Pyre, both hideouts, submarine theft, legendary crisis and Waterfall')
parser.add_argument('--fortree', action='store_true', help='Verify Weather Institute, Fly, Devon Scope and Fortree Kecleon removal')
parser.add_argument('--hms', action='store_true', help='Verify Flash/Rock Smash handoffs, actual rock breaking and Strength reward')
parser.add_argument('--threshold', action='store_true', help='Walk from Littleroot into Route101 with initial route state zero')
parser.add_argument('--insurance', action='store_true', help='Verify compulsory insurance, fast terms, capped charge and nurse refusal')
parser.add_argument('--policy-reader', action='store_true', help='Read all three carol verses from Route102 NPC at normal speed')
parser.add_argument('--soulbond', action='store_true', help='Verify Start menu tracker and linked deaths in party and PC')
parser.add_argument('--map-redesign', action='store_true', help='Check relocated Oldale house doors and return warps')
parser.add_argument('--fresh-opening', action='store_true', help='Verify fresh town start, house doors and connected first route')
parser.add_argument('--birch-gift', action='store_true', help='Verify the real opening hatch grants a lasting party member')
parser.add_argument('--infection-care', action='store_true', help='Verify paid nurse treatment and refusal without money')
parser.add_argument('--qol-summary', action='store_true', help='Verify summary IV/EV cycling without modifying the Pokemon')
parser.add_argument('--web-room', action='store_true', help='Verify remote avatars, expiry and a battery-save fixture')
parser.add_argument('--web-soulbond', action='store_true', help='Verify automatic linked deaths and generate a two-area browser save')
args = parser.parse_args()
if sum([args.web_soulbond,args.web_room,args.qol_summary,args.infection_care,args.birch_gift,args.first_badge,args.rescue is not None,args.rescue_loss,args.steven,args.new_game,args.gym is not None,args.early_story,args.awakening,args.fortree,args.hms,args.threshold,args.insurance,args.policy_reader,args.soulbond,args.map_redesign,args.fresh_opening])>1:
    parser.error('Choose one scenario mode')
root = Path(__file__).resolve().parents[1]
mgba = args.mgba_root.resolve()
source = root / 'tools/test_opening_runtime.c'
required = set(re.findall(r'\bS_(\w+)', source.read_text()))
with (root / 'pokeemerald.elf').open('rb') as f:
    symbols = {}
    owner = ''
    for s in ELFFile(f).get_section_by_name('.symtab').iter_symbols():
        if s['st_info']['type'] == 'STT_FILE':
            owner = s.name
        if s.name in required:
            # Safari has a different static handler with the same name.
            if s.name in ['HandleInputChooseAction','HandleInputChooseMove'] and Path(owner).stem != 'battle_controller_player':
                continue
            if s.name == 'sArea' and Path(owner).stem != 'soulbond':
                continue
            if s.name == 'sMenu' and Path(owner).stem != 'menu':
                continue
            assert s.name not in symbols, f'Ambiguous symbol {s.name} in {owner}'
            symbols[s.name] = s['st_value']
assert required <= symbols.keys(), required - symbols.keys()
ns = {}
harness = (root / 'tools/test_permadeath.py').read_text()
exec(harness[:harness.index('p = syms["gPlayerParty"]')], ns)
party = ns['syms']['gPlayerParty']
ns['call']('CreateMon', party, 309 if args.first_badge else 25, 25 if args.first_badge else 5, 31, 1, 1234, 1, 5678)
if args.first_badge:
    ns['call']('SetMonMoveSlot', party, 55, 0) # Water Gun, learned naturally by Wingull.
if args.steven:
    for i in range(4):
        ns['call']('CreateMon', party+i*100, 150 if i<3 else 25, 100 if i<3 else 50, 31, 1, 8000+i, 1, 5678)
        if i<3:
            ns['call']('SetMonMoveSlot', party+i*100, 58, 0) # Ice Beam; no friendly fire.
if args.gym is not None or args.early_story or args.awakening or args.fortree or args.hms:
    for i in range(2):
        ns['call']('CreateMon', party+i*100, 150, 100, 31, 1, 9000+i, 1, 5678)
        ns['call']('SetMonMoveSlot', party+i*100, 58, 0)
if args.hms:
    ns['call']('SetMonMoveSlot', party, 249, 1) # Rock Smash, a legal Mewtwo HM move.
if args.soulbond:
    ns['setv'](party, 'MET_LOCATION', 17) # Route 102
if args.qol_summary:
    for i,value in enumerate([1,2,3,4,5,6]):
        ns['setv'](party, ['HP_IV','ATK_IV','DEF_IV','SPEED_IV','SPATK_IV','SPDEF_IV'][i], value)
        ns['setv'](party, ['HP_EV','ATK_EV','DEF_EV','SPEED_EV','SPATK_EV','SPDEF_EV'][i], (i+1)*10)
    ns['call']('CalculateMonStats',party)
if args.web_soulbond:
    ns['setv'](party, 'MET_LOCATION', 16)
    ns['call']('CreateMon', party+100, 133, 5, 31, 1, 1235, 1, 5678)
    ns['setv'](party+100, 'MET_LOCATION', 17)
party_bytes = bytes(ns['u'].mem_read(party, 600))
with tempfile.TemporaryDirectory(prefix='opening-runtime-') as folder:
    folder = Path(folder)
    header = '\n'.join(f'#define S_{k} 0x{v:x}' for k,v in symbols.items())
    header += '\n#define GYM_TM_ITEMS {' + ','.join(str(ns['items'][f'ITEM_TM{n:02}']) for n in [8,34,50,42,40,4,3]) + '}'
    header += f'\n#define TEST_ITEM_HM_SURF {ns["items"]["ITEM_HM03"]}'
    header += f'\n#define TEST_ITEM_DEVON_GOODS {ns["items"]["ITEM_DEVON_GOODS"]}'
    for item, number in [('ITEM_HM_FLASH','ITEM_HM05'),('ITEM_HM_ROCK_SMASH','ITEM_HM06'),('ITEM_HM_STRENGTH','ITEM_HM04'),('ITEM_HM_FLY','ITEM_HM02'),('ITEM_HM_CUT','ITEM_HM01'),('ITEM_HM_DIVE','ITEM_HM08'),('ITEM_HM_WATERFALL','ITEM_HM07'),('ITEM_TM_ROCK_TOMB','ITEM_TM39'),('ITEM_POTION','ITEM_POTION')]:
        header += f'\n#define TEST_{item} {ns["items"][number]}'
    for name, num, group in re.findall(r'(MAP_\w+)\s*=\s*\((\d+)\s*\|\s*\((\d+)\s*<<\s*8\)\)', (root/'include/constants/map_groups.h').read_text()):
        header += f'\n#define {name} ({num} | ({group} << 8))'
    (folder/'opening_symbols.h').write_text(header+'\n')
    (folder/'party.bin').write_bytes(party_bytes)
    shutil.copyfile(root/'pokeemerald.gba', folder/'opening.gba')
    executable = folder/'test'
    subprocess.run(['cc', '-include', str(mgba/'build/include/mgba/flags.h'), f'-I{mgba/"include"}', f'-I{mgba/"build"}', f'-I{folder}', str(source), f'-L{mgba/"build"}', f'-Wl,-rpath,{mgba/"build"}', '-lmgba', '-o', str(executable)], check=True)
    for gender in ([0,1] if args.threshold or args.fresh_opening else [0] if args.rescue is not None or args.first_badge or args.rescue_loss or args.steven or args.new_game or args.gym is not None or args.early_story or args.awakening or args.fortree or args.hms or args.threshold or args.insurance or args.policy_reader or args.soulbond or args.map_redesign else [0, 1]):
        command = [str(executable), str(folder/'opening.gba'), str(folder/'party.bin'), str(gender)]
        if args.rescue is not None:
            command.append(str(args.rescue))
        if args.first_badge:
            command.append('3')
        if args.rescue_loss:
            command.append('-1')
        if args.steven:
            command.append('4')
        if args.new_game:
            command.append('5')
        if args.gym is not None:
            command.append(str(10+args.gym))
        if args.early_story:
            command.append('20')
        if args.awakening:
            command.append('21')
        if args.fortree:
            command.append('22')
        if args.hms:
            command.append('23')
        if args.threshold:
            command.append('24')
        if args.web_soulbond:
            command.append('34')
        if args.web_room:
            command.append('33')
        if args.qol_summary:
            command.append('32')
        if args.infection_care:
            command.append('31')
        if args.birch_gift:
            command.append('30')
        if args.fresh_opening:
            command.append('29')
        if args.map_redesign:
            command.append('28')
        if args.soulbond:
            command.append('27')
        if args.insurance:
            command.append('25')
        if args.policy_reader:
            command.append('26')
        if len(command) == 4:
            command.append('29')
        starter_record = folder/'rescued-starter.bin'
        subprocess.run(command, check=True, env={**os.environ, 'RESCUE_STARTER_RECORD': str(starter_record)})
        if args.rescue is not None:
            ns['u'].mem_write(party, starter_record.read_bytes())
            assert ns['get'](party, 'MET_LOCATION') == 0, 'Gifted starter must be received in Littleroot, not Route101'
            print('PASS: real starter receipt is Littleroot; rescue leaves Route101 available')

        if args.birch_gift:
            ns['u'].mem_write(party, starter_record.read_bytes())
            assert ns['get'](party, 'SPECIES') == 253
            assert ns['get'](party, 'LEVEL') == 5
            assert ns['get'](party, 'MET_LEVEL') == 0
            assert ns['get'](party, 'MET_LOCATION') == 1
            assert ns['get'](party, 'HP') > 0
            assert [ns['get'](party, f'MOVE{i}') for i in range(1,5)] == [1,43,45,270]
            print('PASS: received Birch is a real living level-5 Pokemon, hatched in Oldale, with the four human starting moves')
