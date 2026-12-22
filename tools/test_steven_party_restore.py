"""Compiled-ROM regression for Steven's temporary-party death bookkeeping.

Runs the core permadeath suite, then the actual selection, save and restoration
functions. Stops at reset/platform callback boundaries; not a full battle UI test.
"""
from test_permadeath import *
from unicorn import UC_HOOK_INTR

# GBA BIOS memory services used by party selection; no gameplay function is replaced.
def bios_copy(uc, interrupt, data):
    pc = uc.reg_read(UC_ARM_REG_PC)
    opcode = bytes(uc.mem_read(pc - 2, 2))
    assert opcode in (b"\x0b\xdf", b"\x0c\xdf"), opcode.hex()
    source, dest, control = [uc.reg_read(reg) for reg in (UC_ARM_REG_R0, UC_ARM_REG_R1, UC_ARM_REG_R2)]
    size = 4 if opcode[0] == 12 or control & (1 << 26) else 2
    count = control & 0x1fffff
    if opcode[0] == 12:
        count = (count + 7) & ~7
    content = bytes(uc.mem_read(source, size if control & (1 << 24) else count * size))
    uc.mem_write(dest, content * count if control & (1 << 24) else content)

u.hook_add(UC_HOOK_INTR, bios_copy)

# Stop after the early wipe decision, before unrelated overworld/audio work.
def after_wipe_check(uc, addr, size, data):
    if addr == (syms['RandomlyGivePartyPokerus'] & ~1):
        uc.reg_write(UC_ARM_REG_PC, stop | 1)

boundary = u.hook_add(UC_HOOK_CODE, after_wipe_check)
for benched_survivor in (True, False):
    call('ZeroPlayerPartyMons')
    count = 4 if benched_survivor else 3
    for i in range(count):
        call('CreateMon', p + i*100, 25+i, 40, 31, 1, 8000+i, 1, 5678)
    u.mem_write(syms['gPlayerPartyCount'], bytes([count]))
    call('SavePlayerParty')
    u.mem_write(syms['gSelectedOrderFromParty'], bytes([3, 1, 2, 0]))
    call('ReducePlayerPartyToSelectedMons')
    u.mem_write(syms['gSpecialVar_0x8005'], struct.pack('<H', 4))
    call('SetFrontierData')
    for i in range(3):
        setv(p+i*100, 'HP', 0)
    # Both possible partner outcomes must defer the decision to the full party.
    put(syms['gBattleTypeFlags'], (1 << 22) | 8)
    u.mem_write(syms['gPartnerTrainerId'], struct.pack('<H', 3075))
    reset_calls.clear()
    call('ReturnFromBattleToOverworld')
    assert not reset_calls, 'A benched teammate must not be discarded by the temporary party check'
    for i in range(3, 6):
        call('CreateMon', p+i*100, 374, 42, 31, 1, 9000+i, 1, 123)
    reset_calls.clear()
    call('ReturnFromBattleToOverworld')
    assert not reset_calls
    # Mirror the map script's frontier_saveparty -> restore -> wipe check.
    call('SaveSelectedParty')
    call('LoadPlayerParty')
    assert [get(p+i*100, 'PERSONALITY') for i in range(count)] == list(range(8000, 8000+count))
    assert all(get(p+i*100, 'HP') == 0 for i in range(3))
    reset_calls.clear()
    call('CheckForPartyWipe')
    assert len(reset_calls) == (0 if benched_survivor else 1)
    if benched_survivor:
        assert get(p+300, 'HP') > 0
u.hook_del(boundary)
print('PASS: Steven party restoration preserves reordered deaths, keeps benched survivors, and resets a full player wipe despite living partner Pokemon')
