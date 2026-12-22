"""Compiled-ROM checks for dynamite balls; run like test_permadeath.py.

Reuses the ARM harness and its existing regression suite. Does not render
animations or emulate a complete battle. Tests real capture routing and the
HP-update/controller path, including the enemy's persistent death state.
"""

from test_permadeath import *
from unicorn import UC_HOOK_INTR
from math import isqrt


# Capture uses BIOS square root; the bag allocator also uses BIOS memory fill.
def bios(uc, interrupt, data):
    pc = uc.reg_read(UC_ARM_REG_PC)
    instruction = bytes(uc.mem_read(pc - 2, 2))
    if instruction == b"\x08\xdf":
        uc.reg_write(UC_ARM_REG_R0, isqrt(uc.reg_read(UC_ARM_REG_R0)))
    elif instruction in [b"\x0b\xdf", b"\x0c\xdf"]:
        src, dst, control = [uc.reg_read(r) for r in [UC_ARM_REG_R0, UC_ARM_REG_R1, UC_ARM_REG_R2]]
        width = 4 if instruction == b"\x0c\xdf" or control & (1 << 26) else 2
        count = control & 0x1FFFFF
        if instruction == b"\x0c\xdf":
            count = (count + 7) & ~7
        content = bytes(uc.mem_read(src, width)) * count if control & (1 << 24) else bytes(uc.mem_read(src, width * count))
        uc.mem_write(dst, content)
    else:
        raise AssertionError((hex(pc), instruction.hex()))


u.hook_add(UC_HOOK_INTR, bios)
call("InitHeap", 0x01040000, 0x10000)
call("SetBagItemsPointers")
call("VarSet", 0x4060, 3) # Ordinary encounters happen after Birch rescue.

put(syms["gBattleStruct"], 0x01030000)
u.mem_write(syms["gBattlerPositions"], bytes([0, 1, 2, 3]))
u.mem_write(syms["gBattlerAttacker"], b"\0")
call("CreateMon", p, 4, 5, 15, 1, 1234, 1, 5678)
enemy = syms["gEnemyParty"]
call("CreateMon", enemy, 1, 5, 15, 1, 9876, 1, 5678)
battle_enemy = syms["gBattleMons"] + 0x58
u.mem_write(battle_enemy, struct.pack("<H", 1))
u.mem_write(battle_enemy + 0x28, struct.pack("<H", 20))
u.mem_write(battle_enemy + 0x2C, struct.pack("<H", 20))


# Seed the actual game RNG to produce each of 100 equally weighted outcomes.
# This is a fixture for the published LCG, not a replacement RNG function.
def throw(roll, ball="MASTER_BALL", flags=0, starting_count=1):
    seed = (((roll << 16) - 24691) * pow(1103515245, -1, 2**32)) % 2**32
    put(syms["gRngValue"], seed)
    put(syms["gBattleControllerExecFlags"], 0)
    put(syms["gBattleTypeFlags"], flags)
    u.mem_write(syms["gLastUsedItem"], struct.pack("<H", items["ITEM_" + ball]))
    ball_id = items["ITEM_" + ball]
    # Use real bag mutation to model the ball spent by item selection.
    if flags & (1 << 7):
        u.mem_write(syms["gNumSafariBalls"], b"\x00") # Last Safari Ball was spent.
    else:
        remaining = call("CountTotalItemQuantityInBag", ball_id)
        if remaining:
            call("RemoveBagItem", ball_id, remaining)
        assert call("AddBagItem", ball_id, starting_count)
        assert call("RemoveBagItem", ball_id, 1)
    call("Cmd_handleballthrow")
    exploded = struct.unpack("<I", u.mem_read(syms["gBattlescriptCurrInstr"], 4))[0] == syms["BattleScript_DynamiteBallThrow"]
    if flags & (1 << 7):
        assert u.mem_read(syms["gNumSafariBalls"], 1)[0] == int(exploded)
    else:
        assert call("CountTotalItemQuantityInBag", ball_id) == starting_count - 1 + int(exploded)
    return struct.unpack("<I", u.mem_read(syms["gBattlescriptCurrInstr"], 4))[0]


routes = [throw(roll) for roll in range(100)]
assert routes.count(syms["BattleScript_DynamiteBallThrow"]) == 10
assert routes.count(syms["BattleScript_SuccessBallThrow"]) == 90
for ball in [
    "POKE_BALL",
    "GREAT_BALL",
    "ULTRA_BALL",
    "MASTER_BALL",
    "NET_BALL",
    "PREMIER_BALL",
]:
    assert throw(0, ball) == syms["BattleScript_DynamiteBallThrow"]
assert throw(0, "POKE_BALL", starting_count=99) == syms["BattleScript_DynamiteBallThrow"]
throw(1, "POKE_BALL", starting_count=99)
assert throw(0, "SAFARI_BALL", 1 << 7) == syms["BattleScript_DynamiteBallThrow"]
assert throw(0, flags=1 << 3) == syms["BattleScript_TrainerBallBlock"]
assert throw(0, flags=1 << 9) == syms["BattleScript_WallyBallThrow"]
throw(0)
assert struct.unpack("<i", u.mem_read(syms["gBattleMoveDamage"], 4))[0] == 20
# Feed the real damage command its target operand, then process the resulting
# controller request. This verifies the stored Pokemon dies, not just its bar.
put(syms["gBattleControllerExecFlags"], 0)
u.mem_write(0x01002000, bytes([12, 0]))  # datahpupdate BS_TARGET
put(syms["gBattlescriptCurrInstr"], 0x01002000)
u.mem_write(syms["gCurrentMove"], struct.pack("<H", 120))  # Self-Destruct
player_hp = get(p, "HP")
call("Cmd_datahpupdate")
call("OpponentHandleSetMonData")
assert get(enemy, "HP") == 0
setv(enemy, "HP", 20)
assert get(enemy, "HP") == 0
assert get(p, "HP") == player_hp
print(
    "PASS: 10/100 equally weighted rolls explode and refund the exact ball; ordinary throws consume it; all ball types, trainer/tutorial exclusions, lethal enemy damage and player isolation"
)

# The capture rule is enforced before any RNG/throw animation, even if an
# alternate item path reaches the authoritative handler after spending a ball.
# Real wild mons already have the player's OT before GiveMonToPlayer.
put(0x0102000A, 5678)
put(syms['gPokemonStoragePtr'], 0x01050000)
u.mem_write(0x01050000, bytes(0x9000))
u.mem_write(syms['gPlayerParty'], bytes(600))
u.mem_write(syms['gPlayerPartyCount'], b'\0')
u.mem_write(0x01010004, bytes([0, 16])) # Route 101
call('WriteArea', 16, 0)
put(syms['gBattleTypeFlags'], 0)
call('CreateMon', enemy, 13, 5, 15, 1, 9876, 1, 5678)
call('SoulbondRecordEncounter')
call('CreateMon', enemy, 10, 5, 15, 1, 9876, 1, 5678)


def rejected_throw(ball, flags, script):
    item = items['ITEM_' + ball]
    put(syms['gBattleTypeFlags'], flags)
    put(syms['gBattleControllerExecFlags'], 0)
    put(syms['gRngValue'], 123456)
    u.mem_write(syms['gLastUsedItem'], struct.pack('<H', item))
    if flags & 128:
        u.mem_write(syms['gNumSafariBalls'], b'\0')
    else:
        count = call('CountTotalItemQuantityInBag', item)
        if count: call('RemoveBagItem', item, count)
        call('AddBagItem', item, 1)
        call('RemoveBagItem', item, 1)
    hp = get(enemy, 'HP')
    call('Cmd_handleballthrow')
    assert struct.unpack('<I', u.mem_read(syms['gBattlescriptCurrInstr'], 4))[0] == syms[script]
    assert struct.unpack('<I', u.mem_read(syms['gRngValue'], 4))[0] == 123456
    assert struct.unpack('<I', u.mem_read(syms['gBattleControllerExecFlags'], 4))[0] == 0
    assert get(enemy, 'HP') == hp
    assert (u.mem_read(syms['gNumSafariBalls'], 1)[0] if flags & 128 else call('CountTotalItemQuantityInBag', item)) == 1


for ball in ['POKE_BALL','GREAT_BALL','ULTRA_BALL','MASTER_BALL','NET_BALL','PREMIER_BALL']:
    rejected_throw(ball, 0, 'BattleScript_SoulbondWrongSpecies')
rejected_throw('SAFARI_BALL', 128, 'BattleScript_SoulbondWrongSpecies')
assert call('ReadArea', 16) == 13
call('CreateMon', enemy, 13, 5, 15, 1, 9876, 1, 5678)
# The battle species can change (Transform); the encounter's original species
# governs the lock. Use a low catch rate to exercise an ordinary failed throw.
u.mem_write(battle_enemy, struct.pack('<H', 150))
assert throw(1, 'POKE_BALL') == syms['BattleScript_ShakeBallThrow']
assert call('ReadArea', 16) == 13
# A failed throw and dynamite both retain the first-species retry allowance.
assert throw(0) == syms['BattleScript_DynamiteBallThrow']
assert call('ReadArea', 16) == 13
# Successful routing alone is not a catch: committing to party/PC closes it.
assert throw(1) == syms['BattleScript_SuccessBallThrow']
assert call('ReadArea', 16) == 13
call('Cmd_givecaughtmon')
assert call('ReadArea', 16) == 0x8000 | 13
rejected_throw('MASTER_BALL', 0, 'BattleScript_SoulbondAreaCaught')
rejected_throw('SAFARI_BALL', 128, 'BattleScript_SoulbondAreaCaught')
print('PASS: wrong-species and second-catch attempts refund all tested ball types and Safari, consume no RNG, emit no throw or damage; only capture delivery closes the area')

# Selection UI boundaries must reject before spending either a ball or a turn.
# Stop at the real message renderer's entry, before any graphics setup is needed.
def bag_denial(expected_message):
    put(syms['gBattleTypeFlags'], 0)
    u.mem_write(syms['gBattlerInMenuId'], b'\0')
    u.mem_write(syms['gSpecialVar_ItemId'], struct.pack('<H', items['ITEM_POKE_BALL']))
    before = call('CountTotalItemQuantityInBag', items['ITEM_POKE_BALL'])
    renderer = syms['DisplayItemMessage'] & ~1
    def at_renderer(uc, address, size, data):
        if address == renderer: uc.emu_stop()
    hook_id = u.hook_add(UC_HOOK_CODE, at_renderer)
    u.reg_write(UC_ARM_REG_R0, 0)
    u.reg_write(UC_ARM_REG_SP, 0x010FF000)
    u.reg_write(UC_ARM_REG_LR, stop | 1)
    u.emu_start(syms['ItemUseInBattle_PokeBall'] | 1, stop, count=2000000)
    u.hook_del(hook_id)
    assert u.reg_read(UC_ARM_REG_PC) == renderer
    assert u.reg_read(UC_ARM_REG_R2) == syms[expected_message]
    assert u.reg_read(UC_ARM_REG_R3) == syms['CloseItemMessage'] | 1
    assert call('CountTotalItemQuantityInBag', items['ITEM_POKE_BALL']) == before


def safari_denial(expected_script):
    put(syms['gBattleTypeFlags'], 128)
    put(syms['gBattleControllerExecFlags'], 0)
    u.mem_write(syms['gBattlersCount'], b'\x02')
    u.mem_write(syms['gBattleCommunication'], b'\x02') # STATE_WAIT_ACTION_CHOSEN
    u.mem_write(syms['gBattleBufferB'] + 1, b'\x05') # B_ACTION_SAFARI_BALL
    u.mem_write(syms['gNumSafariBalls'], b'\x01')
    call('HandleTurnActionSelectionState')
    assert struct.unpack('<I',u.mem_read(syms['gSelectionBattleScripts'],4))[0] == syms[expected_script]
    assert u.mem_read(syms['gBattleCommunication'],1) == b'\x06' # STATE_SELECTION_SCRIPT
    assert u.mem_read(syms['gNumSafariBalls'],1) == b'\x01'


bag_denial('gText_SoulbondAreaCaught')
safari_denial('BattleScript_SelectSoulbondAreaCaught')
call('WriteArea', 16, 10)
bag_denial('gText_SoulbondWrongSpecies')
safari_denial('BattleScript_SelectSoulbondWrongSpecies')
print('PASS: bag and Safari selection show the correct refusal without spending the last ball; Safari returns to selection')

# A successful capture delivered to the PC also closes its area. Death/release
# later cannot reopen it, and a full PC cannot consume an uncompleted catch.
call('ResetPokemonStorageSystem')
for slot in range(6):
    call('CreateMon', p+slot*100, 4, 5, 15, 1, 1234, 1, 5678)
u.mem_write(syms['gPlayerPartyCount'], b'\x06')
u.mem_write(0x01010004, bytes([0, 17])) # Route 102
call('WriteArea',17,0)
put(syms['gBattleTypeFlags'],0)
call('CreateMon', enemy, 10, 5, 15, 1, 9876, 1, 5678)
call('SoulbondRecordEncounter')
assert get(enemy, 'SPECIES') == 10
call('Cmd_givecaughtmon')
assert call('ReadArea',17) == 0x8000 | 10
assert call('GetBoxMonDataAt',0,0,mondata['MON_DATA_SPECIES']) == 10
boxmon = call('GetBoxedMonPtr',0,0)
u.mem_write(boxmon+19,bytes([u.mem_read(boxmon+19,1)[0] | 16])) # permanent death
assert call('SoulbondCheckCatch',enemy) == 2
call('ZeroBoxMonAt',0,0) # release
assert call('SoulbondCheckCatch',enemy) == 2
# Populate PC from an actual valid boxed Pokemon record.
record = bytes(u.mem_read(p,80))
u.mem_write(0x01050004, record * 420)
call('WriteArea',17,10)
call('Cmd_givecaughtmon')
assert call('ReadArea',17) == 10
print('PASS: PC transfer closes the area; death/release preserve it; failed delivery into full storage does not mark a catch')

# The bag context itself must omit USE on spent areas, before item-use dispatch.
# Stop when the real context has populated its actions and description, just
# before graphics rendering (not initialized in this ARM harness).
# Several menus have a static OpenContextMenu; select the bag's function.
with open('pokeemerald.elf','rb') as elf:
    owner=''
    for symbol in ELFFile(elf).get_section_by_name('.symtab').iter_symbols():
        if symbol['st_info']['type']=='STT_FILE':owner=Path(symbol.name).stem
        if symbol.name=='OpenContextMenu' and owner=='item_menu':
            syms['OpenContextMenu']=symbol['st_value']
put(syms['gBagMenu'],0x01070000)
def ball_context(closed, item='POKE_BALL', pocket=1):
    call('WriteArea',17,(0x8000 if closed else 0)|10)
    put(syms['gBattleTypeFlags'],0)
    u.mem_write(syms['gBagPosition']+4,bytes([1,pocket]))
    u.mem_write(syms['gSpecialVar_ItemId'],struct.pack('<H',items['ITEM_'+item]))
    call('AddBagItem',items['ITEM_'+item],1)
    quantity=call('CountTotalItemQuantityInBag',items['ITEM_'+item])
    render=syms['FillWindowPixelBuffer'] & ~1
    def before_render(uc,address,size,data):
        if address==render:uc.emu_stop()
    hook_id=u.hook_add(UC_HOOK_CODE,before_render)
    u.reg_write(UC_ARM_REG_R0,0);u.reg_write(UC_ARM_REG_SP,0x010FF000);u.reg_write(UC_ARM_REG_LR,stop|1)
    u.emu_start(syms['OpenContextMenu']|1,stop,count=2000000)
    u.hook_del(hook_id)
    assert u.reg_read(UC_ARM_REG_PC)==render
    ptr=struct.unpack('<I',u.mem_read(0x01070000+0x820,4))[0]
    count=u.mem_read(0x01070000+0x828,1)[0]
    actions=bytes(u.mem_read(ptr,count))
    assert actions==(bytes([4]) if closed and pocket==1 else bytes([5,4])),actions
    if closed and pocket==1:
        assert bytes(u.mem_read(syms['gStringVar4'],15))==bytes(u.mem_read(syms['sTextRouteFull'],15))
    assert call('CountTotalItemQuantityInBag',items['ITEM_'+item])==quantity
for item in ['POKE_BALL','GREAT_BALL','ULTRA_BALL','MASTER_BALL','NET_BALL','PREMIER_BALL']:
    ball_context(True,item)
ball_context(False)
ball_context(True,'POTION',0)
print('PASS: spent areas offer CANCEL only for every tested ball; explanation displayed, inventory untouched; eligible balls and Potions retain USE')

# Render the actual healthbox markers into emulated object VRAM. The expected
# pictures come from the existing asset, independently of the renderer's enum.
u.mem_map(0x06000000, 0x20000)
sprites = syms['gSprites']
u.mem_write(sprites, bytes(0x88))
u.mem_write(sprites + 0x38, struct.pack('<h', 1)) # linked healthbar sprite
u.mem_write(sprites + 0x3A, struct.pack('<h', 1)) # opponent battler
u.mem_write(syms['gBattlerPartyIndexes'], bytes(4))
ball_art = Path('graphics/battle_interface/ball_display.4bpp').read_bytes()
marker = 0x06010000 + 9*32
for record, tile in [(10,0), (1,1), (0x8000|10,2)]:
    call('WriteArea',17,record)
    for no_status in [0,1]:
        put(syms['gBattleTypeFlags'],0)
        u.mem_write(marker-32,b'\xFF'*96)
        call('TryAddPokeballIconToHealthbox',0,no_status)
        assert bytes(u.mem_read(marker,32)) == ball_art[tile*32:(tile+1)*32]
        assert bytes(u.mem_read(marker+32,32)) == b'\xFF'*32 # no adjacent tile damage
for flags in [8, 2, 16, 512, 0x1000000]: # trainer/link/first/tutorial/recorded
    put(syms['gBattleTypeFlags'],flags)
    u.mem_write(marker,b'\xFF'*32)
    call('TryAddPokeballIconToHealthbox',0,1)
    assert bytes(u.mem_read(marker,32)) == bytes(32),hex(flags)
print('PASS: actual healthbox VRAM shows eligible/wrong-species/spent-area ball assets, survives status ailments, and clears excluded-battle markers')
