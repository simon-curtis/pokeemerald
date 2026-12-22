"""Compiled-ROM tests for household cash and its persistent collection state.

Run with unicorn and pyelftools after make. Save-block round trips exercise
saved data, not the GBA flash driver. Map entry uses the real temporary reset.
"""

from test_permadeath import *

money = 0x01010000 + 0x490
amounts = [250, 100, 350, 150, 200, 300, 450, 550, 400, 250]
for flag in range(0x20, 0x2A):
    call("FlagClear", flag)
call("SetMoney", money, 0)
for index, amount in enumerate(amounts):
    u.mem_write(syms["gSpecialVar_0x8005"], struct.pack("<H", index))
    before = call("GetMoney", money)
    assert call("TryStealHouseMoney") == 1
    assert call("GetMoney", money) == before + amount
    assert call("TryStealHouseMoney") == 0
    assert call("GetMoney", money) == before + amount
assert call("GetMoney", money) == 3000
# Leaving/re-entering and restoring serialized save-block data do not refill.
snapshot = bytes(u.mem_read(0x01010000, 15752))
call("ClearTempFieldEventData")
for index in range(10):
    u.mem_write(syms["gSpecialVar_0x8005"], struct.pack("<H", index))
    assert call("TryStealHouseMoney") == 0
assert call("GetMoney", money) == 3000
u.mem_write(0x01010000, bytes(15752))
u.mem_write(0x01010000, snapshot)
for index in range(10):
    u.mem_write(syms["gSpecialVar_0x8005"], struct.pack("<H", index))
    assert call("TryStealHouseMoney") == 0
assert call("GetMoney", money) == 3000
# A full wallet must leave the stash available, including a partial-fit case.
call("FlagClear", 0x20)
u.mem_write(syms["gSpecialVar_0x8005"], b"\0\0")
call("SetMoney", money, 999750)
assert call("TryStealHouseMoney") == 2
assert call("GetMoney", money) == 999750 and call("FlagGet", 0x20) == 0
call("SetMoney", money, 999749)
assert call("TryStealHouseMoney") == 1
assert call("GetMoney", money) == 999999
u.mem_write(syms["gSpecialVar_0x8005"], struct.pack("<H", 65535))
assert call("TryStealHouseMoney") == 0
assert call("GetMoney", money) == 999999
print(
    "PASS: ten independent stashes pay 3000 total once; collection survives map reset/save-block round trip; wallet overflow and invalid IDs cannot lose or mint money"
)
