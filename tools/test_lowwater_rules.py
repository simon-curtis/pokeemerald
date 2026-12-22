"""Compiled-ROM survival contracts: permanent death, honest medicine and captures."""
from pathlib import Path
# Retain the existing independent permanent-death contracts, stopping before
# the archived campaign's deliberately damaging Potion expectations.
harness = Path('tools/test_permadeath.py').read_text()
exec(harness[:harness.index('# Ordinary Potions damage')])
for hp in [1,7,20]:
    call('CreateMon',p,1,20,15,1,1234,1,5678)
    maxhp=get(p,'HP');setv(p,'HP',hp)
    assert call('PokemonUseItemEffects',p,items['ITEM_POTION'],0,0,0)==0
    assert get(p,'HP')==min(hp+20,maxhp)
call('HealPlayerParty')
assert call('PokemonUseItemEffects',p,items['ITEM_POTION'],0,0,0)==1
setv(p,'HP',1)
assert call('PokemonUseItemEffects',p,items['ITEM_POTION'],0,0,1)==0
assert struct.unpack('<i',u.mem_read(syms['gBattleMoveDamage'],4))[0]==-20
u.mem_write(syms['gMain']+0x439,b'\x02')
u.mem_write(syms['gBattlersCount'],b'\x02')
assert call('PokemonUseItemEffects',p,items['ITEM_POTION'],0,0,0)==0
assert get(p,'HP')==21
assert struct.unpack('<H',u.mem_read(syms['gBattleMons']+0x28,2))[0]==21
print('PASS: Potions heal 20 HP in field and battle, clamp to max, full-health no-effect, AI healing sign')
u.mem_write(syms['gMain']+0x439,b'\0')
for roll in range(100):
    seed=(((roll<<16)-24691)*pow(1103515245,-1,2**32))%2**32
    put(syms['gRngValue'],seed);put(syms['gBattleTypeFlags'],0)
    call('TryGivePartyInfection')
    assert (u.mem_read(p+19,1)[0]>>5)&3==0
# Even an imported infection flag is inactive in this campaign.
u.mem_write(p+19,bytes([u.mem_read(p+19,1)[0]|0x40]))
assert call('MonHasActiveInfection',p)==0
print('PASS: random infection disabled; imported infection flags cannot cause damage')
# Reuse the real capture setup and BIOS implementation, not mocked battle logic.
capture=Path('tools/test_dynamite.py').read_text()
capture=capture[capture.index('from unicorn import UC_HOOK_INTR'):capture.index('routes = [throw')]
exec(capture)
for roll in range(100):
    assert throw(roll)==syms['BattleScript_SuccessBallThrow']
for ball in ['POKE_BALL','GREAT_BALL','ULTRA_BALL','NET_BALL','PREMIER_BALL']:
    assert throw(0,ball)!=syms['BattleScript_DynamiteBallThrow']
print('PASS: formerly explosive RNG outcomes perform normal catches; balls consumed normally')
encoding={char:int(code,16) for char,code in re.findall(r"'(.)'\s*=\s*([0-9A-F]{2})",Path('charmap.txt').read_text())}
for key,name in {'CARBOS':'CARBOS','X_ATTACK':'X ATTACK','ENERGY_POWDER':'ENERGYPOWDER','ENERGY_ROOT':'ENERGY ROOT','HP_UP':'HP UP','PROTEIN':'PROTEIN','IRON':'IRON','CALCIUM':'CALCIUM','ZINC':'ZINC','X_DEFEND':'X DEFEND'}.items():
    pointer=call('GetItemName',items['ITEM_'+key])
    expected=bytes(encoding[c] for c in name)+b'\xff'
    assert bytes(u.mem_read(pointer,len(expected)))==expected,key
print('PASS: item names use ordinary medicine and battle-item terminology')
