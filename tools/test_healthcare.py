"""Compiled-ROM billing checks. Run with unicorn and pyelftools, after make."""

from test_permadeath import *

u.mem_write(syms["gMain"] + 0x439, b"\0")
call("ZeroPlayerPartyMons")
u.mem_write(syms["gPlayerPartyCount"], b"\x02")
call("CreateMon", p, 1, 5, 15, 1, 1234, 1, 5678)
call("CreateMon", q, 4, 5, 15, 1, 4321, 1, 5678)
money = 0x01010000 + 0x490
# Healthy patients still pay the consultation fee.
call("SetMoney", money, 10000)
call("BufferPokemonCenterBill")
assert call("GetMoney", money) == 10000
assert call("TryPayPokemonCenterBill") == 1
assert call("GetMoney", money) == 9950
# Five missing HP + one status condition: 50 + 50 + 200 = 300.
setv(p, "HP", get(p, "MAX_HP") - 5)
setv(p, "STATUS", 8)  # Poison
call("SetMoney", money, 299)
hp = get(p, "HP")
assert call("TryPayPokemonCenterBill") == 0
assert call("GetMoney", money) == 299
assert get(p, "HP") == hp and get(p, "STATUS") == 8
call("SetMoney", money, 300)
assert call("TryPayPokemonCenterBill") == 1
assert call("GetMoney", money) == 0
call("HealPlayerParty")
assert get(p, "HP") == get(p, "MAX_HP") and get(p, "STATUS") == 0
# No treatment charges for corpses, and payment must not resurrect them.
setv(q, "STATUS", 8)
setv(q, "HP", 0)
call("SetMoney", money, 50)
assert call("TryPayPokemonCenterBill") == 1
assert call("GetMoney", money) == 0
call("HealPlayerParty")
assert get(q, "HP") == 0
print(
    "PASS: consultation, HP/status billing, read-only quote, insufficient/exact funds, treatment and no charges/revival for dead Pokemon"
)

# The same patient must receive the area's published rates inside the actual
# Center map, not just on its outdoor town map. Dead patients stay excluded.
map_ids = {name: (int(group), int(num)) for name, num, group in re.findall(
    r'(MAP_\w+)\s*=\s*\((\d+)\s*\|\s*\((\d+)\s*<<\s*8\)\)',
    Path('include/constants/map_groups.h').read_text())}

def quoted_numbers(symbol):
    raw = bytes(u.mem_read(syms[symbol], 256)).split(b'\xff')[0]
    text = ''.join(chr(ord('0') + c - 0xA1) if 0xA1 <= c <= 0xAA else ' ' for c in raw)
    return [int(x) for x in text.split()]

areas = [
    ('OLDALE_TOWN', 25, 5, 100), ('DEWFORD_TOWN', 25, 5, 100),
    ('LAVARIDGE_TOWN', 25, 5, 100), ('FALLARBOR_TOWN', 25, 5, 100),
    ('VERDANTURF_TOWN', 25, 5, 100), ('PACIFIDLOG_TOWN', 25, 5, 100),
    ('FORTREE_CITY', 25, 5, 100),
    ('PETALBURG_CITY', 50, 10, 200), ('MOSSDEEP_CITY', 50, 10, 200),
    ('SOOTOPOLIS_CITY', 50, 10, 200),
    ('RUSTBORO_CITY', 100, 15, 300), ('SLATEPORT_CITY', 100, 15, 300),
    ('MAUVILLE_CITY', 100, 15, 300), ('LILYCOVE_CITY', 100, 15, 300),
    ('EVER_GRANDE_CITY', 100, 15, 300), ('BATTLE_FRONTIER', 100, 15, 300),
]
centers = [('MAP_' + town + '_POKEMON_CENTER_1F', base, hp_rate, status_rate)
           for town, base, hp_rate, status_rate in areas]
centers += [('MAP_EVER_GRANDE_CITY_POKEMON_LEAGUE_1F', 100, 15, 300),
            ('MAP_TRAINER_HILL_ENTRANCE', 50, 10, 200)]
for name, base, hp_rate, status_rate in centers:
    u.mem_write(0x01010004, bytes(map_ids[name]))
    setv(p, 'HP', get(p, 'MAX_HP') - 5)
    setv(p, 'STATUS', 8)
    total = base + 5 * hp_rate + status_rate
    call('SetMoney', money, total - 1)
    call('BufferPokemonCenterBill')
    assert quoted_numbers('gStringVar1') == [base, 5 * hp_rate], name
    assert quoted_numbers('gStringVar2') == [status_rate], name
    assert quoted_numbers('gStringVar3') == [total], name
    assert call('GetMoney', money) == total - 1
    assert call('TryPayPokemonCenterBill') == 0
    assert call('GetMoney', money) == total - 1
    call('SetMoney', money, total)
    assert call('TryPayPokemonCenterBill') == 1
    assert call('GetMoney', money) == 0
    call('HealPlayerParty')
    assert get(p, 'HP') == get(p, 'MAX_HP') and get(q, 'HP') == 0
print('PASS: quotes and payments match rural/small-city/major-city rates in all 18 nurse locations; insufficient funds and dead-patient exclusions preserved')
