"""Compiled-ROM checks for infection acquisition, walking damage and paid care."""
from pathlib import Path
harness=Path('tools/test_permadeath.py').read_text()
exec(harness[:harness.index('p = syms["gPlayerParty"]')])
p=syms['gPlayerParty']

def fresh():
    u.mem_write(p,bytes(600))
    u.mem_write(syms['gPlayerPartyCount'],b'\x01')
    call('CreateMon',p,253,5,15,1,1234,1,5678)
    put(syms['gBattleTypeFlags'],0)

def infection(mon=p):
    return (u.mem_read(mon+19,1)[0]>>5)&3

def infect(kind,mon=p):
    flags=u.mem_read(mon+19,1)[0]
    u.mem_write(mon+19,bytes([(flags&~0x60)|(kind<<5)]))

def seed_roll(roll, low=0):
    put(syms['gRngValue'],(((roll<<16)+low-24691)*pow(1103515245,-1,2**32))%2**32)

fresh()
acquired=[]
for roll in range(100):
    infect(0);seed_roll(roll)
    call('TryGivePartyInfection')
    acquired.append(infection())
assert sum(bool(x) for x in acquired)==1
kinds=set()
for low in range(20):
    infect(0);seed_roll(0,low);call('TryGivePartyInfection');kinds.add(infection())
assert kinds=={1,2}
for flags in [2,16,512,1<<24,1<<22,1<<26]:
    infect(0);put(syms['gBattleTypeFlags'],flags);seed_roll(0)
    call('TryGivePartyInfection');assert infection()==0
fresh();setv(p,'IS_EGG',1);seed_roll(0);call('TryGivePartyInfection');assert infection()==0
fresh();setv(p,'HP',0);seed_roll(0);call('TryGivePartyInfection');assert infection()==0
fresh();u.mem_write(syms['gPlayerPartyCount'],b'\0');seed_roll(0);call('TryGivePartyInfection')
print('PASS: 1/100 eligible rolls acquires infection, both diagnoses possible; eggs, dead/empty parties and scripted/facility battles excluded')

# Real step counter + field damage, with tasks reset between steps because this
# CPU harness does not run the audiovisual task scheduler.
for kind,damage in [(1,1),(2,2),(3,0)]:
    fresh();infect(kind);call('ClearPoisonStepCounter')
    initial=get(p,'HP')
    for step in range(1,65):
        call('ResetTasks')
        call('UpdatePoisonStepCounter')
        assert get(p,'HP')==initial-(step//32)*damage,(kind,step,get(p,'HP'))
# Standard poison must keep its four-step cadence.
fresh();setv(p,'STATUS',8);call('ClearPoisonStepCounter');initial=get(p,'HP')
for step in range(1,33):
    call('ResetTasks');call('UpdatePoisonStepCounter')
    assert get(p,'HP')==initial-step//4
print('PASS: actual step hook damages active infections every 32 steps; treated diagnosis does not hurt; poison still ticks every four steps')

fresh();infect(2);setv(p,'HP',1);call('VarSet',0x402B,31)
call('ResetTasks');assert call('UpdatePoisonStepCounter')==1
assert get(p,'HP')==0 and u.mem_read(p+19,1)[0]&16
call('HealPlayerParty');call('TreatPartyInfections');assert get(p,'HP')==0 and infection()==2
reset_calls=[]
def reset_hook(uc,addr,size,data):
    if addr==(syms['DoSoftReset']&~1):
        reset_calls.append(addr);uc.reg_write(UC_ARM_REG_PC,stop|1)
u.hook_add(UC_HOOK_CODE,reset_hook)
u.mem_write(syms['gTasks']+8,struct.pack('<h',2))
call('Task_TryFieldPoisonWhiteOut',0);assert len(reset_calls)==1
print('PASS: lethal infection damage sets permanent death; healing/treatment cannot revive; last death reaches return-to-title flow')

fresh();infect(1)
call('SavePlayerParty');infect(0);call('LoadPlayerParty');assert infection()==1
put(syms['gPokemonStoragePtr'],0x01050000);call('ResetPokemonStorageSystem')
call('SetBoxMonAt',0,0,p)
box=call('GetBoxedMonPtr',0,0);call('BoxMonToMon',box,p+100);assert infection(p+100)==1
# Care is an additional local status charge and cannot be bought without cash.
u.mem_write(0x01010004,bytes([0,1]))
call('GetPokemonCenterBill',0x01003000,0x01003004)
charge=struct.unpack('<I',u.mem_read(0x01003004,4))[0];assert charge>0
infect(0);call('GetPokemonCenterBill',0x01003000,0x01003004)
assert struct.unpack('<I',u.mem_read(0x01003004,4))[0]==0
infect(1);call('HealPlayerParty');assert infection()==1
call('SetMoney',0x01010000+0x490,0)
assert call('TryPayPokemonCenterBill')==0 and infection()==1
call('TreatPartyInfections');assert infection()==0
infect(2);call('TreatPartyInfections');assert infection()==3
print('PASS: diagnosis survives party save and PC conversion; bill includes treatment; free HP healing does not cure; care clears chlamydia or suppresses AIDS')
