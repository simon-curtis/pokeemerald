"""Verify starter species creation and Leafeon's data/dex integration in the ROM.
Native selection, rendered portraits and rescue battles use --rescue modes.
"""
from pathlib import Path
import struct
harness = Path('tools/test_permadeath.py').read_text()
exec(harness[:harness.index('p = syms["gPlayerParty"]')])
p = syms['gPlayerParty']
for slot, species, dex, kind in [(0, 136, 136, 10), (1, 252, 387, 12), (2, 134, 134, 11)]:
    assert call('GetStarterPokemon', slot) == species
    call('CreateMon', p, species, 5, 31, 1, 1234, 1, 5678)
    assert get(p, 'SPECIES') == species and get(p, 'LEVEL') == 5
    assert get(p, 'HP') > 0 and get(p, 'MOVE1') == 33 # Tackle at level 5
    assert call('SpeciesToNationalPokedexNum', species) == dex
    assert call('NationalPokedexNumToSpecies', dex) == species
    assert bytes(u.mem_read(syms['gSpeciesInfo'] + species * 28 + 6, 2)) == bytes([kind, kind])
# The new species has actual Leafeon stats, and learns Grass attacks as it levels.
assert bytes(u.mem_read(syms['gSpeciesInfo'] + 252 * 28, 6)) == bytes([65,110,130,95,60,65])
call('CreateMon', p, 252, 15, 31, 1, 1234, 1, 5678)
assert 75 in [get(p, 'MOVE'+str(i)) for i in range(1,5)] # Razor Leaf
# Existing permanent death also applies to the newly installed species.
setv(p, 'HP', 0)
call('HealPlayerParty')
assert get(p, 'HP') == 0
print('PASS: all three starters, level-five moves, types, dex round trips, Leafeon stats/Grass learnset and permanent death')
