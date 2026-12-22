"""ARM-level encounter ledger contracts; native menu/death coverage lives in --soulbond.
Uses the real ROM functions and save structures, without replacing game code.
This checks save-buffer state, not flash persistence.
"""
from pathlib import Path
import struct

harness = Path('tools/test_permadeath.py').read_text()
exec(harness[:harness.index('p = syms["gPlayerParty"]')])
enemy = syms['gEnemyParty']
ledger = 0x01010000 + 0x3598

map_ids = {name: (int(group), int(num)) for name, num, group in re.findall(r'(MAP_\w+)\s*=\s*\((\d+)\s*\|\s*\((\d+)\s*<<\s*8\)\)', Path('include/constants/map_groups.h').read_text())}

def area(n):
    name = {16: 'MAP_ROUTE101', 17: 'MAP_ROUTE102', 18: 'MAP_ROUTE103', 209: 'MAP_DESERT_UNDERPASS'}[n]
    u.mem_write(0x01010004, bytes(map_ids[name]))

def entry(n):
    return call('ReadArea', n)

def encounter(species, flags=0):
    call('CreateMon', enemy, species, 5, 15, 1, 1234, 1, 5678)
    put(syms['gBattleTypeFlags'], flags)
    call('SoulbondRecordEncounter')

area(16) # Route 101
for flags in [8, 16, 512, 2, 1 << 24, 1 << 20]:
    encounter(25, flags)
    call('SoulbondRecordCatch', enemy)
    assert entry(16) == 0
    assert call('SoulbondCheckCatch', enemy) == 0
# Even an intro accidentally started without FIRST_BATTLE must not lock Route101.
encounter(261)
assert entry(16) == 0
call('VarSet', 0x4060, 3) # Rescue finished: actual wild encounters now count.
encounter(13) # Weedle: first eligible wild encounter
assert entry(16) == 13
assert call('SoulbondCheckCatch', enemy) == 0
encounter(10) # Different species after a failed catch/run-away
assert entry(16) == 13
assert call('SoulbondCheckCatch', enemy) == 1
encounter(13)
call('SoulbondRecordCatch', enemy)
assert entry(16) == 0x8000 | 13
assert call('SoulbondCheckCatch', enemy) == 2
encounter(25)
assert entry(16) == 0x8000 | 13
area(17)
encounter(10)
assert entry(17) == 10 and entry(16) == 0x8000 | 13
# A fresh RAM load of the stored save bytes retains both areas and the catch flag.
stored = bytes(u.mem_read(ledger, 384))
u.mem_write(ledger, bytes(384))
u.mem_write(ledger, stored)
encounter(25)
assert entry(17) == 10 and entry(16) == 0x8000 | 13
print('PASS: excludes trainer/tutorial/link/frontier, locks first species across retries, records catch, separates areas, retains saved ledger')

area(209) # Hoenn locations beyond the original Kanto section block
encounter(328)
assert entry(209) == 328 and entry(17) == 10

# Legacy catches cannot reconstruct the true first encounter. Keep it unknown.
area(18)
call('WriteArea', 18, 0x8000)
encounter(25)
assert entry(18) == 0x8000
# Special met locations fit without touching following save fields.
u.mem_write(ledger + 384, b'KEEP')
call('WriteArea', 255, 0x8019)
assert entry(255) == 0x8019 and bytes(u.mem_read(ledger + 384, 4)) == b'KEEP'
print('PASS: late Hoenn/special locations, legacy uncertainty, save bounds')

# A starter/gift with this met location does not consume a wild catch.
area(17)
call('WriteArea', 17, 0)
call('CreateMon', syms['gPlayerParty'], 136, 5, 15, 1, 1234, 1, 5678)
setv(syms['gPlayerParty'], 'MET_LOCATION', 17)
encounter(10)
assert entry(17) == 10 and call('SoulbondCheckCatch', enemy) == 0
# Existing irreversible capture history survives loss of the owned Pokemon.
call('SoulbondRecordCatch', enemy)
u.mem_write(syms['gPlayerParty'], bytes(600))
assert call('SoulbondCheckCatch', enemy) == 2 and entry(17) == 0x8000 | 10
print('PASS: eligibility allows locked-species retries, rejects different species and closed areas; gifts do not consume allowance, release never restores it')

# Repair old starter metadata only, without erasing legitimate encounter history.
call('VarSet', 0x4023, 0)
call('CreateMon', syms['gPlayerParty'], 136, 5, 15, 1, 1234, 1, 0)
setv(syms['gPlayerParty'], 'MET_LOCATION', 16)
put(syms['gPokemonStoragePtr'], 0x01050000)
call('RepairStarterLocation')
assert get(syms['gPlayerParty'], 'MET_LOCATION') == 0
assert entry(16) == 0x8000 | 13
print('PASS: pre-rescue encounter excluded; old starter moved to Littleroot without changing wild capture history')

# First-visit chronology is independent of encounter/catch history.
u.mem_write(ledger, bytes(384))
u.mem_write(0x01010000 + 0x3d88, bytes(64))
for flag in range(0x86f,0x87f):
    call('FlagClear',flag)
def visits():
    count=u.mem_read(ledger+328,1)[0]
    return [u.mem_read(ledger+330+i if i<48 else 0x01010000+0x3d88+i-48,1)[0] for i in range(count)]
for n in [17,16,18,17,16]:
    area(n);call('SoulbondRecordVisit')
assert visits()==[17,16,18]
assert all(entry(n)==0 for n in [16,17,18])
# Save-buffer round trip retains chronology, and repeated loads do not reorder it.
stored=bytes(u.mem_read(0x01010000,0x3dc8))
u.mem_write(0x01010000,bytes(0x3dc8));u.mem_write(0x01010000,stored)
area(17);call('SoulbondRecordVisit');assert visits()==[17,16,18]
# Exercise both halves of the visit list with every distinct authored map area.
sections=enum('include/constants/region_map_sections.h','MAPSEC_')
import json
expected=visits()
for path in sorted(Path('data/maps').glob('*/map.json')):
    m=json.loads(path.read_text());section=sections[m['region_map_section']]
    if m['region_map_section']=='MAPSEC_DYNAMIC':continue
    u.mem_write(0x01010004,bytes(map_ids[m['id']]))
    call('SoulbondRecordVisit')
    if section not in expected:expected.append(section)
assert visits()==expected and len(expected)>48
assert bytes(u.mem_read(ledger+384,4))==stored[0x3598+384:0x3598+388]
# Earlier saves: known visits recovered, labelled unknown order, then new visits append.
u.mem_write(ledger,bytes(384));call('WriteArea',16,13)
call('FlagSet',0x879) # Visited Rustboro, even if no wild encounter happened there.
area(18);call('SoulbondRecordVisit')
assert visits()==[10,16,18] and u.mem_read(ledger+329,1)==b'\x02'
assert entry(16)==13 and entry(18)==0
print('PASS: visited-only chronology, duplicate suppression, save-buffer round trip, all authored areas across both storage halves, and honest legacy migration')

# Old ROMs zero-filled the unused end of each flash sector. Extending the last
# SaveBlock1 chunk into that padding must still validate its existing checksum.
sector=0x01080000
old_size=0x3d88-3*3968
new_size=0x3dc8-3*3968
u.mem_write(sector,bytes((i*17)%256 for i in range(old_size))+bytes(3968-old_size))
assert call('CalculateChecksum',sector,old_size)==call('CalculateChecksum',sector,new_size)
print('PASS: old zero-padded save sector checksum remains valid with visit-order extension')
