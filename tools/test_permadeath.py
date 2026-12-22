"""Exercise the built ROM's permanent-death behavior on an ARM CPU emulator.

Run from the repository root after make:
    uv run --with unicorn --with pyelftools python tools/test_permadeath.py

Uses the ELF symbols and matching ROM, with synthetic save-block memory.
SavePlayerParty/LoadPlayerParty test party record serialization and restoration,
not flash writes. Reset checks stop at DoSoftReset; BIOS, UI and full gameplay
are outside this harness. No production functions are replaced.
"""

from pathlib import Path
import struct
from unicorn import Uc, UC_ARCH_ARM, UC_MODE_THUMB, UC_HOOK_CODE
from unicorn.arm_const import *
from elftools.elf.elffile import ELFFile

with open("pokeemerald.elf", "rb") as f:
    syms = {
        s.name: s["st_value"]
        for s in ELFFile(f).get_section_by_name(".symtab").iter_symbols()
    }
u = Uc(UC_ARCH_ARM, UC_MODE_THUMB)
for addr, size in [
    (0x01000000, 0x100000),
    (0x02000000, 0x40000),
    (0x03000000, 0x8000),
    (0x04000000, 0x10000),
    (0x08000000, 0x2000000),
]:
    u.mem_map(addr, size)
u.mem_write(0x08000000, Path("pokeemerald.gba").read_bytes())


def put(a, n):
    u.mem_write(a, struct.pack("<I", n))


put(syms["gSaveBlock1Ptr"], 0x01010000)
put(syms["gSaveBlock2Ptr"], 0x01020000)
stop = 0x01000000
u.mem_write(stop, b"\x00\xbe")


def hook(uc, addr, size, data):
    if addr == stop:
        uc.emu_stop()


u.hook_add(UC_HOOK_CODE, hook)


def call(name, *args):
    sp = 0x010FF000
    for r, v in zip([UC_ARM_REG_R0, UC_ARM_REG_R1, UC_ARM_REG_R2, UC_ARM_REG_R3], args):
        u.reg_write(r, v)
    for i, v in enumerate(args[4:]):
        put(sp + 4 * i, v)
    u.reg_write(UC_ARM_REG_SP, sp)
    u.reg_write(UC_ARM_REG_LR, stop | 1)
    try:
        u.emu_start(syms[name] | 1, stop, count=2000000)
    except Exception as e:
        raise RuntimeError(f"{name}: pc={u.reg_read(UC_ARM_REG_PC):x}: {e}") from e
    assert u.reg_read(UC_ARM_REG_PC) == stop, f"{name} did not return"
    return u.reg_read(UC_ARM_REG_R0)


# Public enum constants from headers (no gameplay logic reproduced).
import re


def enum(path, prefix):
    body = re.sub(r"//[^\n]*|/\*.*?\*/", "", Path(path).read_text(), flags=re.S)
    names = re.findall(
        r"\b" + prefix + r"[A-Z0-9_]+\b", body.split("enum {", 1)[1].split("};", 1)[0]
    )
    return {n: i for i, n in enumerate(names)}


mondata = enum("include/pokemon.h", "MON_DATA_")
items = enum("include/constants/items.h", "ITEM_")


def get(mon, field):
    return call("GetMonData3", mon, mondata["MON_DATA_" + field], 0)


def setv(mon, field, value):
    put(0x01001000, value)
    call("SetMonData", mon, mondata["MON_DATA_" + field], 0x01001000)


p = syms["gPlayerParty"]
q = p + 100
u.mem_write(syms["gPlayerPartyCount"], b"\x01")
call("CreateMon", p, 1, 5, 15, 1, 1234, 1, 5678)
print("Created", get(p, "SPECIES"), get(p, "HP"))
assert get(p, "HP") > 0
setv(p, "HP", 1)
assert call("PokemonUseItemEffects", p, items["ITEM_SUPER_POTION"], 0, 0, 0) == 0
assert get(p, "HP") > 1
setv(p, "HP", 1)
call("HealPlayerParty")
assert get(p, "HP") == get(p, "MAX_HP")
setv(p, "HP", 0)
assert get(p, "HP") == 0
mailbox = syms["gWebRoom"]
assert int.from_bytes(u.mem_read(mailbox + 40, 4), "little") == 1
assert int.from_bytes(u.mem_read(mailbox + 52, 2), "little") == 1
setv(p, "HP", 0)
assert int.from_bytes(u.mem_read(mailbox + 40, 4), "little") == 1
call("HealPlayerParty")
assert get(p, "HP") == 0
setv(p, "HP", 99)
assert get(p, "HP") == 0
for item in [
    "REVIVE",
    "MAX_REVIVE",
    "REVIVAL_HERB",
    "SACRED_ASH",
    "RARE_CANDY",
    "POTION",
]:
    assert call("PokemonUseItemEffects", p, items["ITEM_" + item], 0, 0, 0) == 1, item
    assert get(p, "HP") == 0, item
call("BoxMonToMon", p, q)
assert get(q, "HP") == 0
call("CalculateMonStats", q)
assert get(q, "HP") == 0
assert call("IsPlayerPartyDead") == 1
call("CreateMon", q, 4, 5, 15, 1, 4321, 1, 5678)
assert get(q, "HP") > 0 and call("IsPlayerPartyDead") == 0
# Saving then loading preserves death; restoring a pre-battle party cannot undo a new death.
u.mem_write(syms["gPlayerPartyCount"], b"\x02")
call("SavePlayerParty")
call("ZeroPlayerPartyMons")
call("LoadPlayerParty")
assert get(p, "HP") == 0 and get(q, "HP") > 0
setv(q, "HP", 0)
call("LoadPlayerParty")
assert get(q, "HP") == 0
assert call("IsPlayerPartyDead") == 1
print(
    "PASS: healing, direct HP restore, all revival items, PC withdrawal, stat recalculation, party save/load and temporary party restoration; living/dead party detection"
)

# Stop at the platform reset boundary: the CPU harness does not emulate the BIOS.
reset_calls = []


def reset_hook(uc, addr, size, data):
    if addr == (syms["DoSoftReset"] & ~1):
        reset_calls.append(addr)
        uc.reg_write(UC_ARM_REG_PC, stop | 1)


u.hook_add(UC_HOOK_CODE, reset_hook)
for entry in ["ReturnFromBattleToOverworld", "DoWhiteOut"]:
    reset_calls.clear()
    call(entry)
    assert len(reset_calls) == 1, entry
# Poison's task must reset even in facilities, before choosing a facility script.
u.mem_write(syms["gTasks"] + 8, struct.pack("<h", 2))
reset_calls.clear()
call("Task_TryFieldPoisonWhiteOut", 0)
assert len(reset_calls) == 1
# Conversion must not mistake initialization of a reused slot for lethal damage.
call("CreateMon", q, 4, 5, 15, 1, 4321, 1, 5678)
call("BoxMonToMon", q, p)
assert get(p, "HP") > 0
call("ZeroPlayerPartyMons")
assert call("IsPlayerPartyDead") == 0
print(
    "PASS: battle wipe, overworld wipe and poison wipe reach reset; healthy PC withdrawal and empty party remain valid"
)

# Ordinary Potions damage living Pokemon, including at full health. Other
# medicines retain their behavior (the Super Potion control above heals).
for starting_hp in [20, 15, 10, 3, 1]:
    call("CreateMon", p, 1, 5, 15, 1, 1234, 1, 5678)
    setv(p, "HP", starting_hp)
    assert call("PokemonUseItemEffects", p, items["ITEM_POTION"], 0, 0, 0) == 0
    assert get(p, "HP") == max(0, starting_hp - 10)
    if starting_hp <= 10:
        call("HealPlayerParty")
        assert get(p, "HP") == 0
        assert call("IsPlayerPartyDead") == 1
# AI items use a signed battle-damage result; positive means damage.
call("CreateMon", p, 1, 5, 15, 1, 1234, 1, 5678)
assert call("PokemonUseItemEffects", p, items["ITEM_POTION"], 0, 0, 1) == 0
assert struct.unpack("<i", u.mem_read(syms["gBattleMoveDamage"], 4))[0] == 10
print(
    "PASS: Potions damage 10 HP, clamp at zero, kill permanently and affect full-health targets; AI damage sign is correct"
)

# A player-used battle Potion must synchronize the active battler's HP too.
u.mem_write(syms["gMain"] + 0x439, b"\x02")
u.mem_write(syms["gBattlersCount"], b"\x02")
for starting_hp in [20, 7]:
    call("CreateMon", p, 1, 5, 15, 1, 1234, 1, 5678)
    setv(p, "HP", starting_hp)
    assert call("PokemonUseItemEffects", p, items["ITEM_POTION"], 0, 0, 0) == 0
    assert get(p, "HP") == max(0, starting_hp - 10)
    assert struct.unpack("<H", u.mem_read(syms["gBattleMons"] + 0x28, 2))[0] == max(
        0, starting_hp - 10
    )
print(
    "PASS: battle Potions synchronize damage and lethal damage with the active battler"
)
