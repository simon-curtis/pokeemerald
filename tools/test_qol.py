"""Compiled ROM checks for read-only move information and IV/EV stat selection."""
from pathlib import Path
harness=Path('tools/test_permadeath.py').read_text()
exec(harness[:harness.index('p = syms["gPlayerParty"]')])
def defines(path,prefix):
    return {n:int(v) for n,v in re.findall(r'#define\s+('+prefix+r'\w+)\s+(\d+)\b',Path(path).read_text())}
moves=defines('include/constants/moves.h','MOVE_')
abilities=defines('include/constants/abilities.h','ABILITY_')
types=defines('include/constants/pokemon.h','TYPE_')
mons=syms['gBattleMons'];enemy=mons+0x58
u.mem_write(syms['gBattlersCount'],b'\x02')
u.mem_write(mons+0x28,struct.pack('<H',20));u.mem_write(enemy+0x28,struct.pack('<H',20))

def matchup(move,t1,t2=None,ability='NONE'):
    u.mem_write(enemy+0x21,bytes([types['TYPE_'+t1],types['TYPE_'+(t2 or t1)]]))
    u.mem_write(enemy+0x20,bytes([abilities['ABILITY_'+ability]]))
    before=bytes(u.mem_read(0x02000000,0x40000))
    result=call('QolTypeMatchup',moves['MOVE_'+move],0,1)
    assert bytes(u.mem_read(0x02000000,0x40000))==before,'Preview mutated battle state or RNG'
    return result
for args,result in [
 (('EMBER','GRASS','BUG'),16), (('EMBER','WATER','DRAGON'),1),
 (('EMBER','GRASS','WATER'),4), (('EMBER','GRASS'),8),
 (('EMBER','WATER'),2), (('THUNDER_SHOCK','GROUND'),0),
 (('TACKLE','GHOST'),0), (('EARTHQUAKE','ELECTRIC',None,'LEVITATE'),0),
 (('WATER_GUN','ROCK',None,'WATER_ABSORB'),0),
 (('THUNDER_SHOCK','WATER',None,'VOLT_ABSORB'),0),
 (('EMBER','GRASS',None,'FLASH_FIRE'),0),
 (('TACKLE','BUG','GHOST','WONDER_GUARD'),0),
 (('EMBER','BUG','GHOST','WONDER_GUARD'),8),
 (('HYPER_VOICE','NORMAL',None,'SOUNDPROOF'),0),
 (('SEISMIC_TOSS','NORMAL'),4), (('SEISMIC_TOSS','GHOST'),0),
 (('STRUGGLE','GHOST'),4)]:
    assert matchup(*args)==result,args
put(mons+0x14,0)
assert call('QolMoveType',moves['MOVE_HIDDEN_POWER'],0)==types['TYPE_FIGHTING']
assert call('QolMovePower',moves['MOVE_HIDDEN_POWER'],0)==30
put(mons+0x14,0x3fffffff)
assert call('QolMoveType',moves['MOVE_HIDDEN_POWER'],0)==types['TYPE_DARK']
assert call('QolMovePower',moves['MOVE_HIDDEN_POWER'],0)==70
for weather,type_ in [(0,'NORMAL'),(1,'WATER'),(8,'ROCK'),(32,'FIRE'),(128,'ICE')]:
    u.mem_write(syms['gBattleWeather'],struct.pack('<H',weather))
    u.mem_write(enemy+0x20,b'\0')
    assert call('QolMoveType',moves['MOVE_WEATHER_BALL'],0)==types['TYPE_'+type_]
    assert call('QolMovePower',moves['MOVE_WEATHER_BALL'],0)==(100 if weather else 50)
u.mem_write(enemy+0x20,bytes([abilities['ABILITY_CLOUD_NINE']]))
assert call('QolMoveType',moves['MOVE_WEATHER_BALL'],0)==types['TYPE_NORMAL']
assert call('QolMovePower',moves['MOVE_WEATHER_BALL'],0)==50
print('PASS: quarter/half/neutral/double/quadruple/immunity matchups, ability blocks, fixed damage, Hidden Power and weather suppression; preview leaves battle state untouched')

# Read actual current-mon fields through the summary's selector, using different
# IVs/EVs for every stat so ordering mistakes cannot pass.
summary=0x01040000;put(syms['sMonSummaryScreen'],summary)
p=summary+12;call('CreateMon',p,25,5,15,1,1234,1,5678)
for stat,name in enumerate(['HP','ATK','DEF','SPEED','SPATK','SPDEF']):
    setv(p,name+'_IV',stat+1);setv(p,name+'_EV',(stat+1)*10)
for view,values in [(1,[1,2,3,4,5,6]),(2,[10,20,30,40,50,60])]:
    u.mem_write(syms['sStatView'],bytes([view]))
    before=bytes(u.mem_read(p,100))
    assert [call('SummaryStatValue',i) for i in range(6)]==values
    assert bytes(u.mem_read(p,100))==before
print('PASS: summary IV/EV selectors use the correct six stored fields without changing the Pokemon')

# The move menu's actual text formatter assigns readable effectiveness colours.
u.mem_write(syms['gActiveBattler'],b'\0')
u.mem_write(syms['gBattlerPositions'],bytes([0,1,2,3]))
u.mem_write(syms['gBattlersCount'],b'\x02')
u.mem_write(enemy+0x20,b'\0')
for move,t1,t2,color,shadow in [('EMBER','GRASS','BUG',5,6),('EMBER','WATER','DRAGON',3,4),('TACKLE','GHOST','GHOST',1,2),('TACKLE','NORMAL','NORMAL',13,15),('GROWL','GHOST','GHOST',13,15)]:
    u.mem_write(enemy+0x21,bytes([types['TYPE_'+t1],types['TYPE_'+t2]]))
    call('MoveSelectionTextColors',0x01006000,moves['MOVE_'+move])
    assert bytes(u.mem_read(0x01006000,5))==bytes([0xfc,4,color,14,shadow])
# A Fire move against one Grass foe and one Water foe must not advertise a
# universal advantage. The R panel remains the per-target source of detail.
u.mem_write(syms['gBattlersCount'],b'\x04')
u.mem_write(enemy+0x21,bytes([types['TYPE_GRASS']]*2))
u.mem_write(mons+3*0x58+0x21,bytes([types['TYPE_WATER']]*2))
u.mem_write(mons+3*0x58+0x28,struct.pack('<H',20))
call('MoveSelectionTextColors',0x01006000,moves['MOVE_EMBER'])
assert bytes(u.mem_read(0x01006000,5))==bytes([0xfc,4,13,14,15])
u.mem_write(syms['gAbsentBattlerFlags'],b'\x08')
call('MoveSelectionTextColors',0x01006000,moves['MOVE_EMBER'])
assert bytes(u.mem_read(0x01006000,5))==bytes([0xfc,4,5,14,6])
print('PASS: actual move text uses green advantage/orange resistance/red immunity/neutral status; mixed doubles stay neutral and absent foes are ignored')
