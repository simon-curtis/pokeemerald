"""Compiled-ROM death text routing; native --soulbond covers acknowledgement."""
from pathlib import Path
harness=Path('tools/test_permadeath.py').read_text()
exec(harness[:harness.index('p = syms["gPlayerParty"]')])
chars={c:int(v,16) for c,v in re.findall(r"'(.)'\s*=\s*([0-9A-F]{2})",Path('charmap.txt').read_text())}
def textbytes(text):return bytes(chars[c] for c in text)
def readtext(addr):return bytes(u.mem_read(addr,256)).split(b'\xff',1)[0]
def expected(area,paged=True):
    return textbytes('Your '+area)+b'\xfe'+textbytes('POKéMON died.')+(b'\xfb' if paged else b'\xfe')+textbytes('Tell the others.')+(b'\xfb' if paged else b'')
p=syms['gPlayerParty'];q=p+100
call('CreateMon',p,25,5,15,1,1234,1,5678)
call('CreateMon',q,253,5,15,1,1235,1,5678)
setv(p,'MET_LOCATION',16);setv(q,'MET_LOCATION',17)
u.mem_write(0x01010004,bytes([0,1])) # Currently Oldale, not either caught route.
for mon,area in [(p,'ROUTE 101'),(q,'ROUTE 102')]:
    for paged in [0,1]:
        call('SoulbondFormatDeathNotice',0x01004000,mon,paged)
        assert readtext(0x01004000)==expected(area,paged)
setv(q,'MET_LOCATION',255)
call('SoulbondFormatDeathNotice',0x01004000,q,1)
assert readtext(0x01004000)==expected('unknown-area')
setv(q,'MET_LOCATION',17)
# Actual battle-message dispatch for recoil/attacker and target deaths, including
# doubles party indices. Enemy deaths retain their normal battle message.
put(syms['gBattleStruct'],0x01030000)
u.mem_write(syms['gBattlerPositions'],bytes([0,1,2,3]))
u.mem_write(syms['gBattlerPartyIndexes'],struct.pack('<4H',0,0,1,1))
u.mem_write(syms['gActiveBattler'],b'\0')
put(syms['gBattleTypeFlags'],0)
for stringid,which in [(28,'gBattlerAttacker'),(29,'gBattlerTarget')]:
    for battler,area in [(0,'ROUTE 101'),(2,'ROUTE 102')]:
        u.mem_write(syms[which],bytes([battler]));call('BufferStringBattle',stringid)
        assert readtext(syms['gDisplayedStringBattle'])==expected(area),(stringid,battler,readtext(syms['gDisplayedStringBattle']),expected(area))
    u.mem_write(syms[which],b'\x01');call('BufferStringBattle',stringid)
    assert textbytes('Tell the others.') not in readtext(syms['gDisplayedStringBattle'])
# Field poison/infection's existing death-notice formatter also uses met area.
setv(p,'HP',0);setv(p,'STATUS',8)
call('FaintFromFieldPoison',0)
assert readtext(syms['gStringVar4'])==expected('ROUTE 101')
assert get(p,'STATUS')==0 and get(p,'HP')==0
print('PASS: exact met-area reminder for attacker/target/doubles and field deaths; unrelated enemy deaths unchanged; safe special-location fallback; final page requires acknowledgement')
