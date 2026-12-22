"""Exercise compiled Birch gift delivery, including PC fallback and full storage."""
from pathlib import Path
harness = Path('tools/test_permadeath.py').read_text()
exec(harness[:harness.index('p = syms["gPlayerParty"]')])
p = syms['gPlayerParty']
put(syms['gPokemonStoragePtr'],0x01050000)
call('ResetPokemonStorageSystem')
u.mem_write(0x01010004,bytes([0,1])) # Oldale
ledger_before=bytes(u.mem_read(0x01013598,384))
call('GiveBirchFromEgg')
assert u.mem_read(syms['gSpecialVar_Result'],2)==b'\0\0'
assert get(p,'SPECIES')==253 and get(p,'LEVEL')==5 and get(p,'MET_LEVEL')==0
assert [get(p,f'MOVE{i}') for i in range(1,5)]==[1,43,45,270]
assert get(p,'HP')==get(p,'MAX_HP')>0
assert call('SpeciesToNationalPokedexNum',253)==388
record=bytes(u.mem_read(p,100))
for i in range(1,6):u.mem_write(p+i*100,record)
u.mem_write(syms['gPlayerPartyCount'],b'\x06')
party_before=bytes(u.mem_read(p,600))
call('GiveBirchFromEgg')
assert u.mem_read(syms['gSpecialVar_Result'],2)==b'\x01\0'
assert call('GetBoxMonDataAt',0,0,mondata['MON_DATA_SPECIES'])==253
assert bytes(u.mem_read(p,600))==party_before
u.mem_write(0x01050004,record[:80]*420)
storage_before=bytes(u.mem_read(0x01050004,80*420))
call('GiveBirchFromEgg')
assert u.mem_read(syms['gSpecialVar_Result'],2)==b'\x02\0'
assert bytes(u.mem_read(0x01050004,80*420))==storage_before
assert bytes(u.mem_read(p,600))==party_before
assert bytes(u.mem_read(0x01013598,384))==ledger_before
print('PASS: Birch gift has real stats/moves/hatch metadata; PC fallback preserves party; full storage refuses without overwrite; all deliveries leave wild-catch ledger unchanged')
