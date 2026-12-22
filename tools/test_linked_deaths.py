"""ARM-level automatic Soulbond ownership and no-echo contract."""
from pathlib import Path
import struct
harness=Path('tools/test_permadeath.py').read_text()
exec(harness[:harness.index('p = syms["gPlayerParty"]')])
p=syms['gPlayerParty'];storage=0x01050000;put(syms['gPokemonStoragePtr'],storage)
call('CreateMon',p,25,5,31,1,1234,1,5678);setv(p,'MET_LOCATION',16)
call('CreateMon',p+100,133,5,31,1,1235,1,5678);setv(p+100,'MET_LOCATION',17)
u.mem_write(syms['gPlayerPartyCount'],b'\x02')
mon=bytes(u.mem_read(p,80));u.mem_write(storage+4,mon);u.mem_write(0x01013030,mon)
u.mem_write(storage+84,mon);u.mem_write(storage+84+19,bytes([mon[19]|4])) # An unhatched egg.
u.mem_write(storage+164,mon)
put(0x01001000,255);call('SetBoxMonData',storage+164,mondata['MON_DATA_MET_LOCATION'],0x01001000)
mask=bytearray(32);mask[2]=1;mask[31]=128;u.mem_write(0x01002000,bytes(mask))
assert call('SoulbondApplyLinkedDeaths',0x01002000,0x01002100)==3
assert get(p,'HP')==0 and get(p+100,'HP')>0
assert u.mem_read(storage+4+19,1)[0]&16
assert u.mem_read(0x01013030+19,1)[0]&16
assert not u.mem_read(storage+84+19,1)[0]&16
assert not u.mem_read(storage+164+19,1)[0]&16
assert int.from_bytes(u.mem_read(syms['gWebRoom']+40,4),'little')==0
assert call('SoulbondApplyLinkedDeaths',0x01002000,0x01002100)==0
call('HealPlayerParty');assert get(p,'HP')==0
print('PASS: matching party/PC/daycare die permanently; other areas, eggs and special locations survive; repeat delivery and linked deaths emit no new room deaths')
