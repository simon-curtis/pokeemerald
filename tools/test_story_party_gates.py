"""Compiled-ROM checks for mandatory double-battle party gates.

Uses the permanent-death harness and its complete core suite first. No production
functions are patched. This covers party eligibility, not full map traversal.
"""
from test_permadeath import *

p = syms['gPlayerParty']
u.mem_write(p, bytes(600))
for i in range(3):
    call('CreateMon', p + 100*i, 25+i, 30, 15, 1, 1000+i, 1, 5678)
u.mem_write(syms['gPlayerPartyCount'], b'\x03')
assert call('GetMonsStateToDoubles') == 0
setv(p + 100, 'HP', 0)
setv(p + 200, 'HP', 0)
assert call('GetMonsStateToDoubles') == 2
assert call('GetMonsStateToDoubles_2') != 0
# Catching/replacing one teammate restores eligibility; healing corpses does not.
call('HealPlayerParty')
assert call('GetMonsStateToDoubles') == 2
call('CreateMon', p + 100, 27, 30, 15, 1, 2000, 1, 5678)
assert call('GetMonsStateToDoubles') == 0
assert call('GetMonsStateToDoubles_2') == 0
print('PASS: mandatory double gates reject dead teammates; replacing a teammate restores eligibility without revival')

# Execute the same script command used by overworld Cut/Rock Smash/Strength/
# Surf/Dive/Waterfall interactions, including a dead user earlier in the party.
import re
move_ids = {name: int(value) for name, value in re.findall(
    r'^#define MOVE_(\w+)\s+(\d+)\s*$', Path('include/constants/moves.h').read_text(), re.M)}
ctx, bytecode = 0x01040000, 0x01040100

def field_user(move):
    u.mem_write(ctx, bytes(128))
    put(ctx + 8, bytecode)  # ScriptContext.scriptPtr in the GBA ABI.
    u.mem_write(bytecode, struct.pack('<H', move))
    call('ScrCmd_checkpartymove', ctx)
    return struct.unpack('<H', u.mem_read(syms['gSpecialVar_Result'], 2))[0]

for name in ('CUT', 'ROCK_SMASH', 'STRENGTH', 'SURF', 'DIVE', 'WATERFALL'):
    call('ZeroPlayerPartyMons')
    for i in range(3):
        call('CreateMon', p + i*100, 151, 40, 31, 1, 3000+i, 1, 5678)
    u.mem_write(syms['gPlayerPartyCount'], b'\x03')
    move = move_ids[name]
    call('SetMonMoveSlot', p, move, 0)
    setv(p, 'HP', 0)
    assert field_user(move) == 6, name + ': corpse must not supply field moves'
    call('HealPlayerParty')
    assert field_user(move) == 6, name + ': healing must not restore a dead HM user'
    call('SetMonMoveSlot', p + 200, move, 0)
    assert field_user(move) == 2, name + ': living replacement must unblock the move'
    setv(p + 200, 'IS_EGG', 1)
    assert field_user(move) == 6, name + ': an egg must not supply field moves'
print('PASS: six progression field-move script gates skip corpses and eggs, accept living replacements')
