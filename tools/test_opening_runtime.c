#include "opening_symbols.h"
#include <assert.h>
#include <mgba/core/core.h>
#include <mgba/core/log.h>
#include <stdio.h>
#include <stdlib.h>
static struct mCore *c;
static unsigned pixels[240*160];
static unsigned frame,scareFrames,hatchFrames,lifecycleFrames,clockFrames;
static int sawMewtwo,sawMagikarp;
static unsigned flyOutFrames,flyInFrames;
static int sawPointlessLanding;
static int activeTask(unsigned function);
static void quiet(struct mLogger *l,int cat,enum mLogLevel level,const char *fmt,va_list args) {}
static struct mLogger logger={.log=quiet};
static unsigned save(void){return c->busRead32(c,S_gSaveBlock1Ptr);}
static unsigned map(void){unsigned s=save();return c->busRead8(c,s+5)|(c->busRead8(c,s+4)<<8);}
static unsigned var(int id){return c->busRead16(c,save()+0x139c+(id-0x4000)*2);}
static void setvar(int id,int v){c->busWrite16(c,save()+0x139c+(id-0x4000)*2,v);}
static int flag(int id){return !!(c->busRead8(c,save()+0x1270+id/8)&(1<<(id%8)));}
static void setflag(int id,int value){unsigned a=save()+0x1270+id/8;unsigned v=c->busRead8(c,a);c->busWrite8(c,a,value?v|(1<<(id%8)):v&~(1<<(id%8)));}
static int pos(int axis){unsigned o=S_gObjectEvents+36*c->busRead8(c,S_gPlayerAvatar+5);return (short)c->busRead16(c,o+0x10+axis*2)-7;}
static int idle(void){return c->busRead32(c,S_gMain+4)==(S_CB2_Overworld|1)&&!c->busRead8(c,S_sLockFieldControls);}
static void tick(unsigned keys){
 c->setKeys(c,keys);c->runFrame(c);frame++;
 if(activeTask(S_Task_FlyOut)>=0)flyOutFrames++;
 if(activeTask(S_Task_FlyIn)>=0){
  flyInFrames++;
  if(map()==MAP_ROUTE101&&(pos(0)==10||pos(0)==11)&&pos(1)==18)sawPointlessLanding=1;
 }
 unsigned cb=c->busRead32(c,S_gMain+4);
 if(cb==(S_CB2_DownstairsScare|1))scareFrames++;
 if(cb==(S_CB2_EggHatch|1))hatchFrames++;
 if(cb==(S_CB2_BirchLifecycle|1))lifecycleFrames++;
 if(cb==(S_CB2_WallClock|1))clockFrames++;
 unsigned enemy=S_gBattleMons+0x58;
 if(c->busRead16(c,enemy)==150&&c->busRead8(c,enemy+0x2a)==100){
  sawMewtwo=1;
  assert(c->busRead32(c,S_gBattlerControllerFuncs)!=(S_HandleInputChooseAction|1));
 }
 if(sawMewtwo&&c->busRead16(c,enemy)==129&&c->busRead8(c,enemy+0x2a)==5)sawMagikarp=1;
}
static void frames(int n,unsigned keys){while(n--)tick(keys);}
static void settle(void){frames(60,0);}
static void finishScene(unsigned expectedMap,int variable,int value){
 for(int i=0;i<12000;i++){
  tick(i%20<3?1:0);
  if(map()==expectedMap&&var(variable)==value&&idle()){settle();return;}
 }
 fprintf(stderr,"Scene did not finish: map=%04x var=%04x value=%u lock=%d callback=%x\n",map(),variable,var(variable),!idle(),c->busRead32(c,S_gMain+4));assert(0);
}
static void loadmap(unsigned m,int x,int y){
 unsigned s=save();c->busWrite8(c,s+4,m>>8);c->busWrite8(c,s+5,m);c->busWrite8(c,s+6,255);
 c->busWrite16(c,s,x);c->busWrite16(c,s+2,y);
 c->busWrite32(c,S_gFieldCallback,S_FieldCB_WarpExitFadeFromBlack|1);c->busWrite32(c,S_gFieldCallback2,0);
 c->busWrite32(c,S_gMain+4,S_CB2_LoadMap|1);frames(180,0);
}
static void axisTo(int axis,int value){
 unsigned start=map();
 for(int i=0;i<2400;i++){
  if(idle()&&pos(axis)==value){settle();return;}
  int d=pos(axis)<value;
  tick(axis?(d?128:64):(d?16:32));
  if(idle()&&map()!=start)break;
 }
 fprintf(stderr,"Failed movement map=%04x pos=%d,%d target axis%d=%d lock=%d\n",map(),pos(0),pos(1),axis,value,c->busRead8(c,S_sLockFieldControls));assert(0);
}
static void walkToMap(unsigned expected,unsigned keys){
 for(int i=0;i<2400;i++){
  tick(keys);
  if(map()==expected&&idle()){settle();return;}
 }
 fprintf(stderr,"Failed warp map=%04x expected=%04x pos=%d,%d\n",map(),expected,pos(0),pos(1));assert(0);
}
static int activeTask(unsigned function){
 for(int t=0;t<16;t++)if(c->busRead8(c,S_gTasks+t*40+4)&&c->busRead32(c,S_gTasks+t*40)==(function|1))return t;
 return -1;
}
static void captureStarter(const char *suffix){
 const char *prefix=getenv("STARTER_CAPTURE");if(!prefix)return;
 char path[512];snprintf(path,sizeof(path),"%s-%s.ppm",prefix,suffix);
 FILE *f=fopen(path,"wb");assert(f);fprintf(f,"P6\n240 160\n255\n");
 for(int i=0;i<240*160;i++){unsigned p=pixels[i];fputc(p&255,f);fputc((p>>8)&255,f);fputc((p>>16)&255,f);}fclose(f);
}
static void rescue(int selection){
 int intentionalLoss=selection<0,returnedToTitle=0,lethalPotionObserved=0;
 if(intentionalLoss)selection=0;
 if(intentionalLoss){
  // A single starting Potion, as obtainable from the bedroom PC.
  unsigned key=c->busRead16(c,c->busRead32(c,S_gSaveBlock2Ptr)+0xac);
  c->busWrite16(c,save()+0x560,TEST_ITEM_POTION);c->busWrite16(c,save()+0x562,1^key);
 }
 setvar(0x4092,7);setvar(0x4050,1);setvar(0x4060,1);
 setflag(0x2bc,0);setflag(0x2d0,0);setflag(0x2ee,0);
 loadmap(MAP_ROUTE101,10,20);frames(20,64);finishScene(MAP_ROUTE101,0x4060,2);
 printf("Pointless flight: out=%u in=%u landedOneTileAhead=%d party=%u\n",flyOutFrames,flyInFrames,sawPointlessLanding,c->busRead8(c,S_gPlayerPartyCount));fflush(stdout);
 assert(flyOutFrames>30&&flyInFrames>30&&sawPointlessLanding&&flag(0x2d));
 assert(c->busRead8(c,S_gPlayerPartyCount)==0);
 axisTo(0,7);frames(1,64);
 int chose=0,declining=0,declined=0,battled=0,portraitFrames=0,checkedSpecies=0,qolChecked=0;
 for(int i=0;i<40000;i++){
  unsigned key=1;
  int task=activeTask(S_Task_HandleStarterChooseInput);
  if(task>=0){
   int cursor=c->busRead16(c,S_gTasks+task*40+8);
   key=cursor<selection?16:cursor>selection?32:1;chose=1;
  }
  if(activeTask(S_Task_HandleConfirmStarterInput)>=0&&++portraitFrames==2)captureStarter("front");
  if(!checkedSpecies&&c->busRead32(c,S_gBattlerControllerFuncs)==(S_HandleInputChooseAction|1)){
   const unsigned expected[]={136,252,134};assert(c->busRead16(c,S_gBattleMons)==expected[selection]);
   captureStarter("battle");checkedSpecies=1;
  }
  if(getenv("QOL_BATTLE_TEST")&&!qolChecked&&c->busRead32(c,S_gBattlerControllerFuncs)==(S_HandleInputChooseMove|1)){
   unsigned hp=c->busRead16(c,S_gBattleMons+0x28);
   frames(1,256);frames(30,0);assert(c->busRead8(c,S_sMoveInfoOpen));captureStarter("move-info");
   assert(c->busRead32(c,S_gBattlerControllerFuncs)==(S_HandleInputChooseMove|1)&&c->busRead16(c,S_gBattleMons+0x28)==hp);
   frames(1,1);frames(30,0);assert(!c->busRead8(c,S_sMoveInfoOpen));
   assert(c->busRead32(c,S_gBattlerControllerFuncs)==(S_HandleInputChooseMove|1));qolChecked=1;
   puts("PASS: R opens move info, A closes without committing an attack or advancing the turn");
  }
  if(map()==MAP_LITTLEROOT_TOWN_PROFESSOR_BIRCHS_LAB&&!declined){
   int menu=activeTask(S_Task_HandleYesNoInput)>=0;
   if(menu){key=2;declining=1;}
   else if(declining)declined=1;
  }
  if(c->busRead32(c,S_gMain+4)==(S_BattleMainCB2|1))battled=1;
  if(intentionalLoss&&c->busRead32(c,S_gBattlerControllerFuncs)==(S_HandleInputChooseMove|1))
   key=c->busRead8(c,S_gMoveSelectionCursor)==1?1:16;
  if(intentionalLoss&&c->busRead32(c,S_gBattlerControllerFuncs)==(S_HandleInputChooseAction|1)&&c->busRead16(c,S_gBattleMons+0x28)<=10)
   key=c->busRead8(c,S_gActionSelectionCursor)==1?1:16;
  tick(i%20<3?key:0);
  if(intentionalLoss&&battled&&c->busRead8(c,S_gPlayerPartyCount)==1
     &&c->busRead16(c,S_gPlayerParty+86)==0&&c->busRead16(c,save()+0x560)!=TEST_ITEM_POTION)
   lethalPotionObserved=1;
  if(battled&&c->busRead32(c,S_gMain+4)==(S_CB2_InitTitleScreen|1)){returnedToTitle=1;break;}
  if(map()==MAP_LITTLEROOT_TOWN_PROFESSOR_BIRCHS_LAB&&var(0x4084)==3&&idle())break;
 }
 printf("Starter %d: selected=%d battle=%d route=%u lab=%u outcome=%d HP=%u map=%04x\n",selection,chose,battled,var(0x4060),var(0x4084),c->busRead8(c,S_gBattleOutcome),c->busRead16(c,S_gPlayerParty+86),map());fflush(stdout);
 if(intentionalLoss){
  printf("Lethal Potion observed=%d; starter loss returned to title=%d\n",lethalPotionObserved,returnedToTitle);fflush(stdout);
  assert(chose&&battled&&lethalPotionObserved&&returnedToTitle);
  puts("PASS: losing the first battle ends the run at title");return;
 }
 assert(chose&&battled&&var(0x4060)==3&&var(0x4084)==3&&idle());
 assert(var(0x4023)==selection&&c->busRead8(c,S_gPlayerPartyCount)==1&&c->busRead16(c,S_gPlayerParty+86)>0);
 assert(c->busRead8(c,S_gBattleOutcome)==1);
 // The actual scripted rescue must leave Route101's entire ledger empty.
 for(int bit=0;bit<10;bit++){
  unsigned offset=16*10+bit;
  assert(!(c->busRead8(c,save()+0x3598+4+offset/8)&(1<<(offset%8))));
 }
 const char *starterOut=getenv("RESCUE_STARTER_RECORD");
 if(starterOut){FILE *out=fopen(starterOut,"wb");assert(out);for(int i=0;i<100;i++)fputc(c->busRead8(c,S_gPlayerParty+i),out);fclose(out);}

 unsigned char original[600];for(int i=0;i<600;i++)original[i]=c->busRead8(c,S_gPlayerParty+i);
 // Norman's first meeting must finish here without any tutorial or party swap.
 setflag(0x74,1);setvar(0x4085,0);setvar(0x4057,0);
 loadmap(MAP_PETALBURG_CITY_GYM,4,108);frames(1,64);
 int tutorial=0;
 for(int i=0;i<12000;i++){
  tick(i%20<3?1:0);
  if(c->busRead32(c,S_gMain+4)==(S_BattleMainCB2|1))tutorial=1;
  assert(map()==MAP_PETALBURG_CITY_GYM);
  if(var(0x4085)==2&&idle())break;
 }
 assert(!tutorial&&var(0x4085)==2&&var(0x4057)==3&&idle());
 assert(c->busRead8(c,S_gPlayerPartyCount)==1);
 for(int i=0;i<600;i++)assert(c->busRead8(c,S_gPlayerParty+i)==original[i]);
 // Old normal saves at either tutorial boundary must resume without the sequence.
 setvar(0x4085,1);loadmap(MAP_PETALBURG_CITY_GYM,4,108);
 assert(var(0x4085)==2&&idle());
 setvar(0x4085,1);setvar(0x4057,2);loadmap(MAP_PETALBURG_CITY,15,8);
 assert(var(0x4085)==2&&var(0x4057)==3&&idle());
 for(int i=0;i<600;i++)assert(c->busRead8(c,S_gPlayerParty+i)==original[i]);
 puts("PASS: Norman sends player onward without Wally, tutorial battle, escort or party swap; old tutorial-boundary saves recover");
 unsigned outBefore=flyOutFrames,inBefore=flyInFrames;
 loadmap(MAP_ROUTE101,10,20);frames(20,64);settle();
 assert(idle()&&var(0x4060)==3&&flyOutFrames==outBefore&&flyInFrames==inBefore);
 puts("PASS: one-tile pre-starter flight, rescue and direct Norman introduction; original party preserved and flight does not repeat");
}
static void firstBadge(const char *partyFile){
 FILE *f=fopen(partyFile,"rb");assert(f);
 for(int i=0;i<600;i++){int b=fgetc(f);assert(b!=EOF);c->busWrite8(c,S_gPlayerParty+i,b);}fclose(f);
 c->busWrite8(c,S_gPlayerPartyCount,1);
 // This is the player's prepared team, not a traded mon subject to obedience.
 unsigned sb2=c->busRead32(c,S_gSaveBlock2Ptr);
 // Trainer ID is unaligned in the save layout; busWrite32 would hit gender.
 for(int i=0;i<4;i++)c->busWrite8(c,sb2+0xa+i,c->busRead8(c,S_gPlayerParty+4+i));
 for(int i=0;i<7;i++)c->busWrite8(c,sb2+i,c->busRead8(c,S_gPlayerParty+20+i));
 c->busWrite8(c,sb2+7,255);
 setflag(0x860,1);setflag(0x74,1);setvar(0x4092,7);setvar(0x4085,2);
 loadmap(MAP_RUSTBORO_CITY_GYM,5,3);frames(1,64);
 unsigned lastHP=~0u;
 for(int i=0;i<30000;i++){
  tick(i%20<3?1:0);
  if(c->busRead32(c,S_gMain+4)==(S_BattleMainCB2|1)){
   if(i%3000==0){printf("Battle menu: frame=%d controller=%x action=%u moveCursor=%u PP=%u enemyHP=%u main=%x\n",i,c->busRead32(c,S_gBattlerControllerFuncs),c->busRead8(c,S_gActionSelectionCursor),c->busRead8(c,S_gMoveSelectionCursor),c->busRead8(c,S_gBattleMons+0x24),c->busRead16(c,S_gBattleMons+0x80),c->busRead32(c,S_gBattleMainFunc));fflush(stdout);}
   unsigned hp=c->busRead16(c,S_gBattleMons+0x28);
   if(hp!=lastHP){printf("Roxanne battle: species=%u level=%u HP=%u move=%u enemy=%u enemyHP=%u\n",c->busRead16(c,S_gBattleMons),c->busRead8(c,S_gBattleMons+0x2a),hp,c->busRead16(c,S_gBattleMons+0xc),c->busRead16(c,S_gBattleMons+0x58),c->busRead16(c,S_gBattleMons+0x58+0x28));fflush(stdout);lastHP=hp;}
  }
  if(flag(0xa5)&&idle())break;
 }
 printf("Roxanne: badge=%d TM=%d city=%u Norman=%u outcome=%d HP=%u\n",flag(0x867),flag(0xa5),var(0x405a),var(0x4085),c->busRead8(c,S_gBattleOutcome),c->busRead16(c,S_gPlayerParty+86));fflush(stdout);
 assert(flag(0x867)&&flag(0xa5)&&flag(0x4f0)&&var(0x405a)==1&&var(0x4085)==3&&idle());
 assert(c->busRead8(c,S_gBattleOutcome)==1);
 // The actual scripted rescue must leave Route101's entire ledger empty.
 for(int bit=0;bit<10;bit++){
  unsigned offset=16*10+bit;
  assert(!(c->busRead8(c,save()+0x3598+4+offset/8)&(1<<(offset%8))));
 }
 const char *starterOut=getenv("RESCUE_STARTER_RECORD");
 if(starterOut){FILE *out=fopen(starterOut,"wb");assert(out);for(int i=0;i<100;i++)fputc(c->busRead8(c,S_gPlayerParty+i),out);fclose(out);}

 // The adjacent-to-Cutter checkpoint retains the badge and party just earned.
 loadmap(MAP_RUSTBORO_CITY_CUTTERS_HOUSE,8,5);frames(1,32);
 for(int i=0;i<5000;i++){tick(i%20<3?1:0);if(flag(0x89)&&idle())break;}
 assert(flag(0x89)&&idle());
 unsigned key=c->busRead16(c,c->busRead32(c,S_gSaveBlock2Ptr)+0xac);
 unsigned cut=0,rockTomb=0;
 for(int i=0;i<64;i++){
  unsigned slot=save()+0x690+4*i,item=c->busRead16(c,slot),quantity=c->busRead16(c,slot+2)^key;
  if(item==TEST_ITEM_HM_CUT)cut+=quantity;
  if(item==TEST_ITEM_TM_ROCK_TOMB)rockTomb+=quantity;
 }
 assert(cut==1&&rockTomb==1);
 puts("PASS: first badge, Rock Tomb reward, next story state and Cut handoff");
}
static void steven(const char *partyFile){
 FILE *f=fopen(partyFile,"rb");assert(f);unsigned char original[600];
 for(int i=0;i<600;i++){int b=fgetc(f);assert(b!=EOF);original[i]=b;c->busWrite8(c,S_gPlayerParty+i,b);}fclose(f);
 c->busWrite8(c,S_gPlayerPartyCount,4);
 unsigned sb2=c->busRead32(c,S_gSaveBlock2Ptr);
 for(int i=0;i<4;i++)c->busWrite8(c,sb2+0xa+i,c->busRead8(c,S_gPlayerParty+4+i));
 for(int i=0;i<7;i++)c->busWrite8(c,sb2+i,c->busRead8(c,S_gPlayerParty+20+i));
 c->busWrite8(c,sb2+7,255);
 setvar(0x4092,7);setvar(0x405d,2);setvar(0x409f,2);
 setflag(0x35e,0);setflag(0x35f,0);setflag(0x860,1);
 for(int i=0;i<7;i++)setflag(0x867+i,1);
 loadmap(MAP_MOSSDEEP_CITY_SPACE_CENTER_2F,1,9);frames(1,64);
 int selected=0,battled=0;
 for(int i=0;i<60000;i++){
  unsigned key=1;
  if(!battled&&activeTask(S_Task_HandleChooseMonInput)>=0){
   int count=0,order[]={2,0,1};
   while(count<3&&c->busRead8(c,S_gSelectedOrderFromParty+count))count++;
   if(count<3){int cursor=c->busRead8(c,S_gPartyMenu+9),want=order[count];key=cursor<want?128:cursor>want?64:1;}
   else {selected=1;assert(c->busRead8(c,S_gSelectedOrderFromParty)==3&&c->busRead8(c,S_gSelectedOrderFromParty+1)==1&&c->busRead8(c,S_gSelectedOrderFromParty+2)==2);}
  }
  if(!battled&&c->busRead32(c,S_gMain+4)==(S_BattleMainCB2|1)){
   battled=1;
   assert(c->busRead32(c,S_gBattleTypeFlags)&(1<<22));
   assert(c->busRead16(c,S_gPartnerTrainerId)==3075);
   assert(c->busRead32(c,S_gPlayerParty)==8002);
   printf("Steven battle started: reordered party selected through UI\n");fflush(stdout);
  }
  tick(i%20<3?key:0);
  if(i%6000==0){printf("Steven frame=%d selected=%d battle=%d state=%u callback=%x\n",i,selected,battled,var(0x409f),c->busRead32(c,S_gMain+4));fflush(stdout);}
  if(flag(0x75)&&idle())break;
 }
 printf("Steven victory: selected=%d battle=%d won=%d house=%u party=%u lock=%d\n",selected,battled,flag(0x75),var(0x40c6),c->busRead8(c,S_gPlayerPartyCount),!idle());fflush(stdout);
 assert(selected&&battled&&flag(0x75)&&var(0x40c6)==1&&var(0x409f)==3&&idle());
 assert(c->busRead8(c,S_gBattleOutcome)==1&&c->busRead8(c,S_gPlayerPartyCount)==4);
 for(int i=0;i<4;i++)assert(c->busRead32(c,S_gPlayerParty+i*100)==8000+i);
 for(int i=300;i<400;i++)assert(c->busRead8(c,S_gPlayerParty+i)==original[i]);
 loadmap(MAP_MOSSDEEP_CITY_STEVENS_HOUSE,3,7);
 finishScene(MAP_MOSSDEEP_CITY_STEVENS_HOUSE,0x40c6,2);
 assert(flag(0x7b));
 unsigned key=c->busRead16(c,c->busRead32(c,S_gSaveBlock2Ptr)+0xac),dive=0;
 for(int i=0;i<64;i++){unsigned slot=save()+0x690+i*4;if(c->busRead16(c,slot)==TEST_ITEM_HM_DIVE)dive+=c->busRead16(c,slot+2)^key;}
 assert(dive==1);walkToMap(MAP_MOSSDEEP_CITY,128);
 puts("PASS: Steven partner UI/battle, original party order and bench restored, Dive received and house exited");
}
static void newGameIntro(void){
 int naming=0,newGame=0,arrived=0;
 for(int i=0;i<40000;i++){
  unsigned cb=c->busRead32(c,S_gMain+4),key=1;
  if(cb==(S_CB2_NamingScreen|1)){
   naming++;
   // Type a few characters, START jumps to OK, then accept.
   if(naming>=60&&naming<80)key=8;
  }
  if(cb==(S_CB2_NewGame|1))newGame=1;
  tick(i%20<3?key:0);
  if(map()==MAP_LITTLEROOT_TOWN&&var(0x4092)==7&&idle()){arrived=1;break;}
  if(i%6000==0){printf("New game frame=%d callback=%x naming=%d\n",i,cb,naming);fflush(stdout);}
 }
 printf("New game: naming=%d started=%d town=%d\n",naming,newGame,arrived);fflush(stdout);
 assert(naming&&newGame&&arrived);
 assert(pos(0)==9&&pos(1)==16&&c->busRead8(c,S_gPlayerPartyCount)==0);
 assert(clockFrames==0&&scareFrames==0);
 puts("PASS: real title, name entry and fresh square introduction; player control without truck/clock or save-state injection");
}
static unsigned tmQuantity(unsigned item){
 unsigned key=c->busRead16(c,c->busRead32(c,S_gSaveBlock2Ptr)+0xac),quantity=0;
 for(int i=0;i<64;i++){unsigned slot=save()+0x690+4*i;if(c->busRead16(c,slot)==item)quantity+=c->busRead16(c,slot+2)^key;}
 return quantity;
}
static void gym(int badge,const char *partyFile){
 unsigned maps[]={MAP_DEWFORD_TOWN_GYM,MAP_MAUVILLE_CITY_GYM,MAP_LAVARIDGE_TOWN_GYM_1F,MAP_PETALBURG_CITY_GYM,MAP_FORTREE_CITY_GYM,MAP_MOSSDEEP_CITY_GYM,MAP_SOOTOPOLIS_CITY_GYM_1F};
 int xs[]={4,5,13,4,15,23,8},ys[]={4,3,10,3,3,8,3};
 unsigned tms[]=GYM_TM_ITEMS,index=badge-2;
 FILE *f=fopen(partyFile,"rb");assert(f);
 for(int i=0;i<600;i++){int b=fgetc(f);assert(b!=EOF);c->busWrite8(c,S_gPlayerParty+i,b);}fclose(f);
 c->busWrite8(c,S_gPlayerPartyCount,2);
 unsigned sb2=c->busRead32(c,S_gSaveBlock2Ptr);
 for(int i=0;i<4;i++)c->busWrite8(c,sb2+0xa+i,c->busRead8(c,S_gPlayerParty+4+i));
 for(int i=0;i<7;i++)c->busWrite8(c,sb2+i,c->busRead8(c,S_gPlayerParty+20+i));
 c->busWrite8(c,sb2+7,255);
 c->busWrite8(c,sb2+0x15,c->busRead8(c,sb2+0x15)|2); // SET battle style.
 setflag(0x860,1);setflag(0x74,1);setvar(0x4092,7);setvar(0x4085,badge<6?badge+1:7);
 setflag(0x304,0);setflag(0x391,0);
 for(int i=1;i<badge;i++)setflag(0x866+i,1);
 loadmap(maps[index],xs[index],ys[index]);frames(1,64);
 int battled=0;
 for(int i=0;i<50000;i++){
  tick(i%20<3?1:0);
  if(c->busRead32(c,S_gMain+4)==(S_BattleMainCB2|1))battled=1;
  if(i%9000==0){printf("Gym %d frame=%d battle=%d badge=%d map=%04x\n",badge,i,battled,flag(0x866+badge),map());fflush(stdout);}
  if(flag(0xa4+badge)&&idle()&&(badge!=5||flag(0x7a)))break;
 }
 printf("Gym %d: battle=%d badge=%d TMflag=%d TMquantity=%u outcome=%u lock=%d\n",badge,battled,flag(0x866+badge),flag(0xa4+badge),tmQuantity(tms[index]),c->busRead8(c,S_gBattleOutcome),!idle());fflush(stdout);
 assert(battled&&flag(0x866+badge)&&flag(0xa4+badge)&&tmQuantity(tms[index])==1&&idle());
 assert(c->busRead8(c,S_gBattleOutcome)==1);
 // The actual scripted rescue must leave Route101's entire ledger empty.
 for(int bit=0;bit<10;bit++){
  unsigned offset=16*10+bit;
  assert(!(c->busRead8(c,save()+0x3598+4+offset/8)&(1<<(offset%8))));
 }
 const char *starterOut=getenv("RESCUE_STARTER_RECORD");
 if(starterOut){FILE *out=fopen(starterOut,"wb");assert(out);for(int i=0;i<100;i++)fputc(c->busRead8(c,S_gPlayerParty+i),out);fclose(out);}

 if(badge==5){assert(map()==MAP_PETALBURG_CITY_WALLYS_HOUSE&&flag(0x7a)&&tmQuantity(TEST_ITEM_HM_SURF)==1);puts("PASS: Norman battle, automatic escort to Wally's house and Surf inventory reward");}
 if(badge==7)assert(var(0x405d)==1&&var(0x409f)==1); // Space Center raid unlocked.
 puts("PASS: gym battle, badge, TM inventory and resumed field control");
}
static int finishFlag(int expected,int limit){
 int battles=0,wasBattle=0;
 for(int i=0;i<limit;i++){
  tick(i%20<3?1:0);
  int battle=c->busRead32(c,S_gMain+4)==(S_BattleMainCB2|1);
  if(battle&&!wasBattle)battles++;
  wasBattle=battle;
  if(flag(expected)&&idle()){settle();return battles;}
 }
 fprintf(stderr,"Flag %x not completed: map=%04x callback=%x lock=%d\n",expected,map(),c->busRead32(c,S_gMain+4),!idle());assert(0);return battles;
}
static void earlyStory(const char *partyFile){
 FILE *f=fopen(partyFile,"rb");assert(f);
 for(int i=0;i<600;i++){int b=fgetc(f);assert(b!=EOF);c->busWrite8(c,S_gPlayerParty+i,b);}fclose(f);
 c->busWrite8(c,S_gPlayerPartyCount,2);
 unsigned sb2=c->busRead32(c,S_gSaveBlock2Ptr);
 for(int i=0;i<4;i++)c->busWrite8(c,sb2+0xa+i,c->busRead8(c,S_gPlayerParty+4+i));
 for(int i=0;i<7;i++)c->busWrite8(c,sb2+i,c->busRead8(c,S_gPlayerParty+20+i));
 c->busWrite8(c,sb2+7,255);c->busWrite8(c,sb2+0x15,c->busRead8(c,sb2+0x15)|2);
 setflag(0x860,1);setflag(0x74,1);setvar(0x4092,7);
 setflag(0x377,0);setflag(0x3ab,0);setflag(0x3ae,0);setflag(0x39f,0);setflag(0x39e,0);
 unsigned key=c->busRead16(c,sb2+0xac);
 c->busWrite16(c,save()+0x5d8,TEST_ITEM_DEVON_GOODS);c->busWrite16(c,save()+0x5da,1^key);
 loadmap(MAP_SLATEPORT_CITY_OCEANIC_MUSEUM_2F,13,7);frames(1,64);
 int battles=finishFlag(0x95,40000);assert(battles==2&&flag(0x384));
 for(int i=0;i<30;i++)assert(c->busRead16(c,save()+0x5d8+4*i)!=TEST_ITEM_DEVON_GOODS);
 puts("Museum: both battles won, Devon Goods delivered, Route110 blockade cleared");fflush(stdout);
 loadmap(MAP_METEOR_FALLS_1F_1R,14,17);frames(20,128);finishScene(MAP_METEOR_FALLS_1F_1R,0x40bf,1);
 assert(flag(0xcf)&&flag(0x333));
 puts("Meteor Falls: theft scene completed and Route112 Magma blockade cleared");fflush(stdout);
 loadmap(MAP_MT_CHIMNEY,13,7);frames(1,64);battles=finishFlag(0x8b,40000);
 assert(battles==1&&flag(0x39f)&&flag(0x39e)&&c->busRead8(c,S_gBattleOutcome)==1);
 puts("PASS: Museum, Meteor Falls and Mt Chimney events carry progression forward; checkpoint warps skip connecting routes");
}
static void awakening(const char *partyFile){
 FILE *f=fopen(partyFile,"rb");assert(f);
 for(int i=0;i<600;i++){int b=fgetc(f);assert(b!=EOF);c->busWrite8(c,S_gPlayerParty+i,b);}fclose(f);
 c->busWrite8(c,S_gPlayerPartyCount,2);
 unsigned sb2=c->busRead32(c,S_gSaveBlock2Ptr);
 for(int i=0;i<4;i++)c->busWrite8(c,sb2+0xa+i,c->busRead8(c,S_gPlayerParty+4+i));
 for(int i=0;i<7;i++)c->busWrite8(c,sb2+i,c->busRead8(c,S_gPlayerParty+20+i));
 c->busWrite8(c,sb2+7,255);c->busWrite8(c,sb2+0x15,c->busRead8(c,sb2+0x15)|2);
 setflag(0x860,1);setflag(0x74,1);setvar(0x4092,7);
 for(int i=1;i<=7;i++)setflag(0x866+i,1);
 // Sleeping legendaries and leaders, before either awakening; no victory flags.
 setflag(0x352,0);setflag(0x355,1);setflag(0x359,0);
 setflag(0x2dd,0);setflag(0x35b,1);setflag(0x33c,1);setflag(0x33d,1);setflag(0x33f,1);
 setflag(0x394,0);setflag(0x395,0);setflag(0x39c,0);
 loadmap(MAP_MT_PYRE_SUMMIT,23,8);frames(20,64);finishFlag(0xd4,12000);
 assert(flag(0x34f)&&flag(0x394)&&flag(0x395));
 // The real emblem item check arms the entrance trigger on map resume.
 loadmap(MAP_JAGGED_PASS,13,14);assert(var(0x40c8)==1);
 frames(20,128);finishScene(MAP_JAGGED_PASS,0x40c8,2);
 loadmap(MAP_JAGGED_PASS,16,19);walkToMap(MAP_MAGMA_HIDEOUT_1F,64);
 puts("Mt Pyre emblem received; Jagged Pass item check opens actual Magma entrance");fflush(stdout);
 loadmap(MAP_MAGMA_HIDEOUT_4F,15,21);frames(1,16);
 int battles=finishFlag(0x6f,40000);
 assert(battles==1&&var(0x4058)==1&&var(0x40a0)==1&&flag(0x359));
 assert(c->busRead8(c,S_gBattleOutcome)==1);
 // The actual scripted rescue must leave Route101's entire ledger empty.
 for(int bit=0;bit<10;bit++){
  unsigned offset=16*10+bit;
  assert(!(c->busRead8(c,save()+0x3598+4+offset/8)&(1<<(offset%8))));
 }
 const char *starterOut=getenv("RESCUE_STARTER_RECORD");
 if(starterOut){FILE *out=fopen(starterOut,"wb");assert(out);for(int i=0;i<100;i++)fputc(c->busRead8(c,S_gPlayerParty+i),out);fclose(out);}

 puts("Groudon: awakening animation and Maxie battle finished; Slateport event unlocked");fflush(stdout);
 loadmap(MAP_SLATEPORT_CITY,28,14);frames(1,64);
 finishScene(MAP_SLATEPORT_CITY_HARBOR,0x4058,2);
 axisTo(0,9);frames(20,32);finishFlag(0x61,12000);
 assert(var(0x40a0)==2&&flag(0x335)&&flag(0x336));
 puts("Stern interview, natural harbor warp and submarine theft clear Aqua Hideout entrance");fflush(stdout);
 loadmap(MAP_AQUA_HIDEOUT_B2F,23,20);frames(1,64);
 assert(finishFlag(0x70,30000)==1&&flag(0x354));
 puts("Matt battle and submarine departure set Lilycove sea-route unlock flags");fflush(stdout);
 // Skip connecting journeys, retaining the actual party and event results.
 loadmap(MAP_SEAFLOOR_CAVERN_ROOM9,17,43);frames(20,64);
 int archieBattle=0;
 for(int i=0;i<50000;i++){
  tick(i%20<3?1:0);
  if(c->busRead32(c,S_gMain+4)==(S_BattleMainCB2|1))archieBattle=1;
  if(map()==MAP_ROUTE128&&var(0x407b)==2&&idle())break;
 }
 printf("Kyogre: battle=%d map=%04x cavern=%u route=%u city=%u weatherFlag=%d lock=%d\n",archieBattle,map(),var(0x40a2),var(0x407b),var(0x405e),flag(0x88a),!idle());fflush(stdout);
 assert(archieBattle&&c->busRead8(c,S_gBattleOutcome)==1);
 assert(map()==MAP_ROUTE128&&var(0x40a2)==1&&var(0x407b)==2&&var(0x405e)==1&&idle());
 assert(flag(0x81)&&flag(0x53)&&flag(0x88a));
 assert(flag(0x33c)&&flag(0x33d)&&flag(0x33f)&&flag(0x35b));
 puts("Both awakenings passed; continuing through Sootopolis resolution");fflush(stdout);
 loadmap(MAP_SOOTOPOLIS_CITY,43,32);finishScene(MAP_SOOTOPOLIS_CITY,0x405e,2);
 assert(flag(0x53)&&flag(0x88a));
 loadmap(MAP_SOOTOPOLIS_CITY,20,37);frames(1,64);finishFlag(0x133,15000);
 assert(map()==MAP_CAVE_OF_ORIGIN_ENTRANCE);
 loadmap(MAP_CAVE_OF_ORIGIN_B1F,9,14);frames(1,64);
 int choseSkyPillar=0;
 for(int i=0;i<15000;i++){
  unsigned key=1;
  if(activeTask(S_Task_HandleMultichoiceInput)>=0){
   key=c->busRead8(c,S_sMenu+2)==2?1:128;choseSkyPillar=1;
  }
  tick(i%20<3?key:0);
  if(flag(0x137)&&idle())break;
 }
 assert(choseSkyPillar&&flag(0x137)&&var(0x405e)==3&&idle());
 loadmap(MAP_SKY_PILLAR_OUTSIDE,17,13);finishScene(MAP_SKY_PILLAR_OUTSIDE,0x405e,4);
 puts("Sootopolis fight, Steven escort, Wallace choice and Sky Pillar entrance scene passed");fflush(stdout);
 loadmap(MAP_SKY_PILLAR_TOP,14,10);frames(20,64);finishScene(MAP_SKY_PILLAR_TOP,0x40ca,1);
 assert(var(0x405e)==5);
 loadmap(MAP_SOOTOPOLIS_CITY,43,32);finishScene(MAP_SOOTOPOLIS_CITY,0x40ca,3);
 assert(!flag(0x88a)&&!flag(0x53));
 puts("Rayquaza awakened; Sootopolis resolution finished and weather crisis cleared");fflush(stdout);
 loadmap(MAP_SOOTOPOLIS_CITY,33,36);frames(1,64);finishFlag(0x135,12000);
 axisTo(0,34);frames(1,64);finishFlag(0x9e,12000);
 assert(pos(0)==31&&pos(1)==34);
 frames(1,64);finishFlag(0x138,12000);
 assert(tmQuantity(TEST_ITEM_HM_WATERFALL)==1);
 // Wallace has moved out of the way: enter the actual reopened gym door.
 walkToMap(MAP_SOOTOPOLIS_CITY_GYM_1F,64);
 puts("PASS: awakening-to-resolution checkpoints, Waterfall inventory and actual reopened gym entrance; connecting journeys and Sky Pillar climb skipped");
}
static void fortree(const char *partyFile){
 FILE *f=fopen(partyFile,"rb");assert(f);
 for(int i=0;i<600;i++){int b=fgetc(f);assert(b!=EOF);c->busWrite8(c,S_gPlayerParty+i,b);}fclose(f);
 c->busWrite8(c,S_gPlayerPartyCount,2);
 unsigned sb2=c->busRead32(c,S_gSaveBlock2Ptr);
 for(int i=0;i<4;i++)c->busWrite8(c,sb2+0xa+i,c->busRead8(c,S_gPlayerParty+4+i));
 for(int i=0;i<7;i++)c->busWrite8(c,sb2+i,c->busRead8(c,S_gPlayerParty+20+i));
 c->busWrite8(c,sb2+7,255);c->busWrite8(c,sb2+0x15,c->busRead8(c,sb2+0x15)|2);
 setflag(0x860,1);setflag(0x74,1);setvar(0x4092,7);
 for(int i=1;i<=5;i++)setflag(0x866+i,1);
 setflag(0x37a,0);setflag(0x3e0,1);setflag(0x3cc,0);
 loadmap(MAP_ROUTE119_WEATHER_INSTITUTE_2F,5,6);frames(1,32);
 int battle=0;
 for(int i=0;i<35000;i++){
  unsigned key=activeTask(S_Task_HandleYesNoInput)>=0?2:1; // Decline gift nickname.
  tick(i%20<3?key:0);
  if(c->busRead32(c,S_gMain+4)==(S_BattleMainCB2|1))battle=1;
  if(flag(0x97)&&idle())break;
 }
 assert(battle&&flag(0x97)&&flag(0x37a)&&var(0x40b3)==1&&idle());
 assert(c->busRead8(c,S_gPlayerPartyCount)==3&&c->busRead8(c,S_gPlayerParty+200+84)==25);
 puts("Weather Institute: Shelly defeated, Castform gift received, bridge blockade removed");fflush(stdout);
 loadmap(MAP_ROUTE119,25,32);frames(20,64);
 assert(finishFlag(0x6e,35000)==1&&var(0x4072)==1&&var(0x40b3)==2);
 assert(tmQuantity(TEST_ITEM_HM_FLY)==1);
 puts("Route119: rival battle, Fly inventory and Scott departure passed");fflush(stdout);
 loadmap(MAP_ROUTE120,13,16);frames(1,64);
 assert(finishFlag(0x11d,30000)==1&&flag(0x3cc));
 loadmap(MAP_FORTREE_CITY,25,9);frames(1,64);
 finishFlag(0x127,12000);
 assert(flag(0x3c9));axisTo(1,8);
 puts("PASS: Weather Institute, Fly and Devon Scope; real scope use removes Fortree blocker and player walks onto its former tile; connecting routes skipped");
}
static void hms(const char *partyFile){
 FILE *f=fopen(partyFile,"rb");assert(f);
 for(int i=0;i<600;i++){int b=fgetc(f);assert(b!=EOF);c->busWrite8(c,S_gPlayerParty+i,b);}fclose(f);
 c->busWrite8(c,S_gPlayerPartyCount,2);
 unsigned sb2=c->busRead32(c,S_gSaveBlock2Ptr);
 for(int i=0;i<4;i++)c->busWrite8(c,sb2+0xa+i,c->busRead8(c,S_gPlayerParty+4+i));
 for(int i=0;i<7;i++)c->busWrite8(c,sb2+i,c->busRead8(c,S_gPlayerParty+20+i));
 c->busWrite8(c,sb2+7,255);c->busWrite8(c,sb2+0x15,c->busRead8(c,sb2+0x15)|2);
 setflag(0x860,1);setflag(0x74,1);setvar(0x4092,7);
 for(int i=1;i<=3;i++)setflag(0x866+i,1);
 loadmap(MAP_GRANITE_CAVE_1F,36,10);frames(1,64);finishFlag(0x6d,12000);
 assert(tmQuantity(TEST_ITEM_HM_FLASH)==1);
 loadmap(MAP_MAUVILLE_CITY_HOUSE1,5,4);frames(1,32);finishFlag(0x6b,12000);
 assert(tmQuantity(TEST_ITEM_HM_ROCK_SMASH)==1);
 puts("Flash and Rock Smash handoffs: actual inventory rewards verified");fflush(stdout);
 setvar(0x409a,3);setflag(0x327,0);setflag(0x3d7,0);setflag(0x3a3,0);setflag(0x3a4,0);
 loadmap(MAP_RUSTURF_TUNNEL,24,6);frames(1,64);finishFlag(0x6a,16000);
 assert(tmQuantity(TEST_ITEM_HM_STRENGTH)==1&&flag(0x3a3)&&flag(0xc7)&&var(0x409a)==6);
 assert(flag(0x327)&&flag(0x3d7));
 axisTo(1,5);axisTo(0,23); // Walk through the smashed rock and vacated NPC tile.
 puts("PASS: actual Rock Smash field animation opens Rusturf Tunnel, reunion completes and Strength enters inventory; connecting routes skipped");
}
static void threshold(void){
 setvar(0x4092,7);setvar(0x4050,1);setvar(0x4060,0);
 setflag(0x2bc,0);setflag(0x2d0,0);setflag(0x2ee,0);
 loadmap(MAP_LITTLEROOT_TOWN,11,2);frames(20,64);
 finishScene(MAP_LITTLEROOT_TOWN,0x4050,2);axisTo(1,0);
 frames(20,64);
 for(int i=0;i<4000;i++){
  tick(i%20<3?1:0);
  if(map()==MAP_ROUTE101&&var(0x4060)==2&&idle())break;
 }
 printf("Threshold: map=%04x xy=%d,%d state=%u flyOut=%u flyIn=%u oneAhead=%d flag=%d lock=%d\n",map(),pos(0),pos(1),var(0x4060),flyOutFrames,flyInFrames,sawPointlessLanding,flag(0x2d),!idle());fflush(stdout);
 assert(flyOutFrames>30&&flyInFrames>30&&sawPointlessLanding&&var(0x4060)==2&&idle());
 puts("PASS: actual Littleroot-to-Route101 connection triggers one-tile flight before rescue");
}
static unsigned money(void){return c->busRead32(c,save()+0x490)^c->busRead32(c,c->busRead32(c,S_gSaveBlock2Ptr)+0xac);}
static void insurance(void){
 unsigned amounts[]={3000,8000,0};
 for(int trial=0;trial<3;trial++){
  setflag(0x2e,0);setvar(0x404e,4);setvar(0x4092,7);
  unsigned key=c->busRead32(c,c->busRead32(c,S_gSaveBlock2Ptr)+0xac);
  c->busWrite32(c,save()+0x490,amounts[trial]^key);
  loadmap(MAP_OLDALE_TOWN,6,17);frames(50,64);
  unsigned menuFrames=0,termFrames=0;
  for(int i=0;i<12000;i++){
   unsigned button=1;
   int menu=activeTask(S_Task_HandleMultichoiceInput);
   if(menu>=0){
    menuFrames++;
    if(menuFrames<80)button=2; // B must not escape either Yes choice.
    else button=c->busRead8(c,S_sMenu+2)==(trial%2)?1:128;
   }
   if(activeTask(S_Task_InsuranceTerms)>=0){
    termFrames++;button=0;
    const char *capture=getenv("INSURANCE_CAPTURE");
    if(capture&&trial==0&&termFrames==55){
     FILE *f=fopen(capture,"wb");assert(f);fprintf(f,"P6\n240 160\n255\n");
     for(int px=0;px<240*160;px++){fputc(pixels[px]&255,f);fputc((pixels[px]>>8)&255,f);fputc((pixels[px]>>16)&255,f);}fclose(f);
    }
   }
   tick(i%20<3?button:0);
   if(flag(0x2e)&&idle())break;
  }
  printf("Insurance trial=%d money=%u menuFrames=%u termsFrames=%u flag=%d map=%04x idle=%d\n",trial,money(),menuFrames,termFrames,flag(0x2e),map(),idle());fflush(stdout);
  assert(flag(0x2e)&&idle()&&menuFrames>=80&&termFrames>=100&&termFrames<180);
  assert(money()==(amounts[trial]>4000?amounts[trial]-4000:0));
  axisTo(0,7);axisTo(1,4);frames(1,64);
  int refusal=0;
  for(int i=0;i<2400;i++){
   int same=1;for(int j=0;j<24;j++)if(c->busRead8(c,S_gStringVar4+j)!=c->busRead8(c,S_Text_NurseRejectInsurance+j))same=0;
   if(same)refusal=1;
   unsigned button=activeTask(S_Task_HandleYesNoInput)>=0?2:1;
   tick(i%20<3?button:0);
   if(refusal&&idle())break;
  }
  assert(refusal&&idle());
  unsigned balance=money();axisTo(1,7);walkToMap(MAP_OLDALE_TOWN,128);
  frames(50,64);frames(300,0);
  assert(map()==MAP_OLDALE_TOWN_POKEMON_CENTER_1F&&idle()&&money()==balance);
 }
 puts("PASS: real door entry, both Yes choices, B blocked, automatic fast-scrolling terms, capped 4000 charge, nurse refusal and no repeat charge");
}
static void policyReader(void){
 setvar(0x4092,7);loadmap(MAP_ROUTE102,46,10);frames(1,64);frames(20,1);frames(180,0);
 assert(!idle());
 unsigned len=0;
 while(c->busRead8(c,S_Route102_Text_Carol+len)!=255){
  assert(c->busRead8(c,S_gStringVar4+len)==c->busRead8(c,S_Route102_Text_Carol+len));len++;
 }
 assert(len>500&&len<1000);
 for(int i=0;i<12000&&!idle();i++)tick(i%20<3?1:0);
 assert(idle());axisTo(0,47);
 puts("PASS: complete carol displayed, waits for input, reading finishes and path remains clear");
}
static void soulbond(const char *partyFile){
 FILE *f=fopen(partyFile,"rb");assert(f);unsigned char mon[100];assert(fread(mon,1,100,f)==100);fclose(f);
 unsigned storage=c->busRead32(c,S_gPokemonStoragePtr);
 for(int i=0;i<100;i++){c->busWrite8(c,S_gPlayerParty+i,mon[i]);c->busWrite8(c,S_gPlayerParty+100+i,mon[i]);}
 for(int i=0;i<80;i++)c->busWrite8(c,storage+4+i,mon[i]);
 c->busWrite8(c,S_gPlayerPartyCount,2);
 setflag(0x860,1);setflag(0x861,1);setflag(0x862,1);setvar(0x4092,7);
 setvar(0x4060,3);
 loadmap(MAP_ROUTE101,10,20);
 loadmap(MAP_ROUTE103,9,9);
 loadmap(MAP_ROUTE102,47,10);
 loadmap(MAP_ROUTE101,10,20); // Revisit does not move this entry.
 loadmap(MAP_ROUTE102,47,10);
 frames(1,8);frames(50,0);
 for(int i=0;i<4;i++){frames(1,128);frames(15,0);}
 frames(1,1);frames(60,0);
 assert(c->busRead32(c,S_gMenuCallback)==(S_SoulbondMenuInput|1));
 assert(c->busRead16(c,S_sArea)==0); // First visit: hometown.
 const unsigned visitOrder[]={16,18,17,0};
 for(int i=0;i<4;i++){frames(1,128);frames(20,0);assert(c->busRead16(c,S_sArea)==visitOrder[i]);}
 frames(1,64);frames(20,0);assert(c->busRead16(c,S_sArea)==17);
 puts("PASS: menu contains only visited areas in first-visit order; revisits do not reorder or duplicate; navigation wraps");
 // Gift/legacy ownership is visible, but opening the menu must not invent a catch.
 for(int bit=0;bit<10;bit++){
  unsigned offset=17*10+bit;
  assert(!(c->busRead8(c,save()+0x3598+4+offset/8)&(1<<(offset%8))));
 }
 // Reproduce an old intro record, then exercise cancel and confirmed repair.
 unsigned oldRoute=save()+0x3598+4+20;
 c->busWrite8(c,oldRoute,5); // Poochyena (261) plus the old caught bit.
 c->busWrite8(c,oldRoute+1,(c->busRead8(c,oldRoute+1)&~3)|3);
 frames(1,64);frames(20,0);frames(1,64);frames(20,0); // Route102 -> Route103 -> Route101.
 frames(1,4);frames(20,0);frames(1,2);frames(20,0);
 assert(c->busRead8(c,oldRoute)==5&&(c->busRead8(c,oldRoute+1)&3)==3);
 frames(1,4);frames(20,0);frames(1,1);frames(20,0);
 assert(c->busRead8(c,oldRoute)==0&&(c->busRead8(c,oldRoute+1)&3)==0);
 assert(!(c->busRead8(c,S_gPlayerParty+19)&16));
 frames(1,128);frames(20,0);frames(1,128);frames(20,0); // Back to Route102 and the existing death checks.
 puts("PASS: Route101 intro repair is explicit, cancellable, clears only the route record and leaves Pokemon intact");
 // Capture the real menu for visual inspection.
 FILE *shot=fopen("/tmp/pokemon-soulbond.ppm","wb");fprintf(shot,"P6\n240 160\n255\n");
 for(int i=0;i<240*160;i++){unsigned p=pixels[i];fputc(p&255,shot);fputc((p>>8)&255,shot);fputc((p>>16)&255,shot);}fclose(shot);
 frames(1,1);frames(20,0);frames(1,2);frames(20,0);
 assert(!(c->busRead8(c,S_gPlayerParty+19)&16));
 frames(1,1);frames(20,0);frames(1,1);frames(20,0);
 assert(c->busRead8(c,S_gPlayerParty+19)&16);assert(c->busRead16(c,S_gPlayerParty+86)==0);
 assert(c->busRead32(c,S_gWebRoom+40)==1);
 assert(!(c->busRead8(c,S_gPlayerParty+119)&16));
 // The death reminder must be acknowledged before menu navigation resumes.
 assert(c->busRead8(c,S_sDeathNotice));
 frames(1,1);frames(20,0);assert(!c->busRead8(c,S_sDeathNotice));
 // Cycle past the second party member to the PC catch, and kill that one.
 frames(1,16);frames(20,0);frames(1,16);frames(20,0);
 frames(1,1);frames(20,0);frames(1,1);frames(20,0);
 assert(c->busRead32(c,S_gWebRoom+40)==2);
 storage=c->busRead32(c,S_gPokemonStoragePtr);assert(c->busRead8(c,storage+4+19)&16);assert(!(c->busRead8(c,S_gPlayerParty+119)&16));
 assert(c->busRead8(c,S_sDeathNotice));
 frames(1,2);frames(20,0); // Acknowledge the PC death notice.
 frames(1,2);frames(30,0);assert(idle());axisTo(0,48);
 // Reopen: cursor remains on SOULBOND. Kill the remaining living party member.
 frames(1,8);frames(50,0);frames(1,1);frames(30,0);
 for(int i=0;i<3;i++){frames(1,128);frames(20,0);}
 frames(1,16);frames(20,0);
 frames(1,1);frames(20,0);frames(1,1);
 int title=0;for(int i=0;i<6000;i++){tick(i%20<3?1:0);if(c->busRead32(c,S_gMain+4)==(S_CB2_InitTitleScreen|1)){title=1;break;}}
 assert(title);
 puts("PASS: nine-entry Start menu, owned gifts displayed without consuming capture allowance, cancel, selected party death, selected PC death, field return and last-party death to title");
}
static void mapRedesign(void){
 setvar(0x404e,4);setvar(0x4092,7);
 const unsigned destinations[]={MAP_OLDALE_TOWN_HOUSE1,MAP_OLDALE_TOWN_HOUSE2};
 const int xs[]={3,15},ys[]={6,12};
 for(int i=0;i<2;i++){
  loadmap(MAP_OLDALE_TOWN,xs[i],ys[i]);
  walkToMap(destinations[i],64);
  walkToMap(MAP_OLDALE_TOWN,128);
  assert(pos(0)==xs[i]&&pos(1)==ys[i]);
 }
 puts("PASS: both relocated Oldale doors enter the correct interior and return to their new exterior approach");
}
static void freshOpening(void){
 finishScene(MAP_LITTLEROOT_TOWN,0x4092,7);
 assert(c->busRead8(c,S_gPlayerPartyCount)==0);
 assert(pos(0)==9&&pos(1)==16);
 // Follow both shores, visiting every relocated building with real input.
 axisTo(0,10);axisTo(1,12);axisTo(0,6);
 walkToMap(MAP_LITTLEROOT_TOWN_BRENDANS_HOUSE_1F,64);
 walkToMap(MAP_LITTLEROOT_TOWN,128);assert(pos(0)==6&&pos(1)==12);
 axisTo(0,11);axisTo(1,26);axisTo(0,5);axisTo(1,25);
 walkToMap(MAP_LITTLEROOT_TOWN_MAYS_HOUSE_1F,64);
 walkToMap(MAP_LITTLEROOT_TOWN,128);assert(pos(0)==5&&pos(1)==25);
 axisTo(1,26);axisTo(0,11);axisTo(1,12);axisTo(0,29);
 axisTo(1,26);axisTo(0,24);axisTo(1,25);
 walkToMap(MAP_LITTLEROOT_TOWN_PACKING_HOUSE,64);
 walkToMap(MAP_LITTLEROOT_TOWN,16);assert(pos(0)==24&&pos(1)==25);
 axisTo(1,26);axisTo(0,29);axisTo(1,9);axisTo(0,26);axisTo(1,8);
 walkToMap(MAP_LITTLEROOT_TOWN_PROFESSOR_BIRCHS_LAB,64);
 walkToMap(MAP_LITTLEROOT_TOWN,128);assert(pos(0)==26&&pos(1)==8);
 axisTo(1,9);axisTo(0,10);axisTo(1,0);
 walkToMap(MAP_ROUTE101,64);finishScene(MAP_ROUTE101,0x4060,2);
 assert(flyOutFrames>30&&flyInFrames>30);
 assert(c->busRead8(c,save()+0x3598+328)==2);
 assert(c->busRead8(c,save()+0x3598+330)==0&&c->busRead8(c,save()+0x3598+331)==16);
 puts("PASS: connected Route101 crossing records the visit; hometown interiors add no duplicate areas");
 puts("PASS: fresh town introduction, all four new building entrances/returns, free movement and real Route101 rescue handoff");
}
static void birchGift(const char *partyFile){
 FILE *f=fopen(partyFile,"rb");assert(f);unsigned char original[100];assert(fread(original,1,100,f)==100);fclose(f);
 for(int i=0;i<100;i++)c->busWrite8(c,S_gPlayerParty+i,original[i]);
 c->busWrite8(c,S_gPlayerPartyCount,1);
 setflag(0x860,1);setflag(0x861,1);setflag(0x862,1);setvar(0x4092,7);setvar(0x4060,3);
 setvar(0x404e,0);loadmap(MAP_OLDALE_TOWN,6,17);
 finishScene(MAP_OLDALE_TOWN,0x404e,4);
 assert(hatchFrames>100&&lifecycleFrames==0&&c->busRead8(c,S_gPlayerPartyCount)==2);
 for(int i=0;i<100;i++)assert(c->busRead8(c,S_gPlayerParty+i)==original[i]);
 axisTo(0,7);axisTo(0,6);axisTo(0,7);
 assert(lifecycleFrames==0&&c->busRead8(c,S_gPlayerPartyCount)==2);
 loadmap(MAP_OLDALE_TOWN,6,17);frames(300,0);
 assert(idle()&&var(0x404e)==4&&c->busRead8(c,S_gPlayerPartyCount)==2);
 const char *outPath=getenv("RESCUE_STARTER_RECORD");assert(outPath);
 FILE *out=fopen(outPath,"wb");assert(out);for(int i=0;i<100;i++)fputc(c->busRead8(c,S_gPlayerParty+100+i),out);fclose(out);
 puts("PASS: real Oldale egg scene delivers a second party member, preserves the starter, never evolves/releases, and never duplicates on revisit");
}
static void infectionCare(const char *partyFile){
 FILE *f=fopen(partyFile,"rb");assert(f);unsigned char mon[100];assert(fread(mon,1,100,f)==100);fclose(f);
 setflag(0x2e,1);setflag(0x860,1);setflag(0x861,1);setflag(0x862,1);setvar(0x4092,7);
 for(int trial=0;trial<2;trial++){
  for(int slot=0;slot<2;slot++){
   for(int i=0;i<100;i++)c->busWrite8(c,S_gPlayerParty+100*slot+i,mon[i]);
   c->busWrite8(c,S_gPlayerParty+100*slot+19,(mon[19]&~0x60)|((slot+1)<<5));
  }
  c->busWrite8(c,S_gPlayerPartyCount,2);
  unsigned key=c->busRead32(c,c->busRead32(c,S_gSaveBlock2Ptr)+0xac);
  c->busWrite32(c,save()+0x490,(trial?0:1000)^key);
  loadmap(MAP_OLDALE_TOWN_POKEMON_CENTER_1F,7,4);frames(1,64);settle();
  int started=0;
  for(int i=0;i<12000;i++){
   tick(i%20<3?1:0);
   if(!idle())started=1;
   if(started&&idle())break;
  }
  assert(started&&idle());
  unsigned first=(c->busRead8(c,S_gPlayerParty+19)>>5)&3;
  unsigned second=(c->busRead8(c,S_gPlayerParty+119)>>5)&3;
  assert(first==(trial?1:0)&&second==(trial?2:3));
  assert(money()==(trial?0:775));
 }
 puts("PASS: actual nurse dialogue charges for both infections and treats after payment; insufficient funds preserve money and diagnoses");
}
static void qolSummary(const char *partyFile){
 FILE *f=fopen(partyFile,"rb");assert(f);unsigned char original[100];assert(fread(original,1,100,f)==100);fclose(f);
 for(int i=0;i<100;i++)c->busWrite8(c,S_gPlayerParty+i,original[i]);
 c->busWrite8(c,S_gPlayerPartyCount,1);setflag(0x860,1);setflag(0x861,1);setflag(0x862,1);setvar(0x4092,7);setvar(0x4060,3);
 loadmap(MAP_ROUTE102,47,10);
 frames(1,8);frames(50,0);frames(1,128);frames(20,0);frames(1,1);frames(180,0);
 frames(1,1);frames(30,0);frames(1,1);frames(180,0);
 assert(c->busRead32(c,S_sMonSummaryScreen));
 frames(1,16);frames(180,0);captureStarter("stats");
 assert(c->busRead8(c,S_sStatView)==0);
 for(int i=1;i<=3;i++){
  frames(1,1);frames(60,0);assert(c->busRead8(c,S_sStatView)==i%3);
  captureStarter(i==1?"ivs":i==2?"evs":"stats-again");
 }
 for(int i=0;i<100;i++)assert(c->busRead8(c,S_gPlayerParty+i)==original[i]);
 frames(1,2);frames(180,0);
 puts("PASS: real party summary cycles stats/IVs/EVs, redraws and closes without modifying the Pokemon");
}
static int remoteSprites(void){
 int count=0;for(int i=0;i<64;i++)if((c->busRead8(c,S_gSprites+i*68+0x3e)&1)&&c->busRead32(c,S_gSprites+i*68+0x1c)==(S_WebRoomSprite|1))count++;return count;
}
static void webRoom(void){
 finishScene(MAP_LITTLEROOT_TOWN,0x4092,7);
 assert(c->busRead32(c,S_gWebRoom)==0x4d524d45);
 assert(c->busRead32(c,S_gWebRoom+12)==312);
 assert(c->busRead8(c,S_gWebRoom+35));
 unsigned objects=0;for(int i=0;i<16;i++)objects+=c->busRead8(c,S_gObjectEvents+i*36)&1;
 c->busWrite32(c,S_gWebRoom+172,1);
 for(int i=0;i<3;i++){
  unsigned p=S_gWebRoom+184+i*16;
  c->busWrite16(c,p,MAP_LITTLEROOT_TOWN>>8);c->busWrite16(c,p+2,MAP_LITTLEROOT_TOWN&255);
  c->busWrite16(c,p+4,(pos(0)+i+1)*16);c->busWrite16(c,p+6,pos(1)*16);
  c->busWrite8(c,p+8,i%2);c->busWrite8(c,p+9,1);c->busWrite8(c,p+10,3);c->busWrite8(c,p+11,1);
 }
 c->busWrite32(c,S_gWebRoom+176,1);c->busWrite32(c,S_gWebRoom+180,1);c->busWrite32(c,S_gWebRoom+172,2);
 frames(10,0);assert(remoteSprites()==3);assert(c->busRead32(c,S_gWebRoom+232)==1);
 unsigned after=0;for(int i=0;i<16;i++)after+=c->busRead8(c,S_gObjectEvents+i*36)&1;assert(objects==after);
 // Walk through the remote player's square using real controller input.
 axisTo(0,10);assert(pos(0)==10);assert(remoteSprites()==3);
 captureStarter("remote-avatars");
 frames(200,0);assert(remoteSprites()==0);
 c->busWrite32(c,S_gWebRoom+176,2);frames(5,0);assert(remoteSprites()==3);
 loadmap(MAP_LITTLEROOT_TOWN_BRENDANS_HOUSE_1F,3,6);assert(remoteSprites()==0);
 loadmap(MAP_LITTLEROOT_TOWN,10,16);
 c->busWrite32(c,S_gWebRoom+180,0);frames(5,0);assert(remoteSprites()==0);
 // Generate a real battery save through the game's SAVE menu for browser tests.
 frames(1,8);frames(50,0);
 for(int i=0;i<3;i++){frames(1,128);frames(15,0);}
 frames(1,1);frames(80,0);
 for(int i=0;i<1500;i++)tick(i%30==0?1:0);
 captureStarter("save-fixture");
 void *sram=NULL;size_t size=c->savedataClone(c,&sram);fprintf(stderr,"Battery size %zu callback %x menu %x\n",size,c->busRead32(c,S_gMain+4),c->busRead32(c,S_gMenuCallback));assert(size==131072);
 const char *path=getenv("WEB_SAVE_FIXTURE");if(path){FILE *f=fopen(path,"wb");assert(f);assert(fwrite(sram,1,size,f)==size);fclose(f);}free(sram);
 puts("PASS: three remote avatars render without collision objects; walking through, heartbeat expiry, other-map hiding and disabling work; battery-save fixture exported");
}
static void webSoulbond(const char *partyFile){
 finishScene(MAP_LITTLEROOT_TOWN,0x4092,7);
 FILE *f=fopen(partyFile,"rb");assert(f);unsigned char mons[600];assert(fread(mons,1,600,f)==600);fclose(f);
 for(int i=0;i<600;i++)c->busWrite8(c,S_gPlayerParty+i,mons[i]);c->busWrite8(c,S_gPlayerPartyCount,2);
 unsigned storage=c->busRead32(c,S_gPokemonStoragePtr);
 for(int i=0;i<80;i++){c->busWrite8(c,storage+4+i,mons[i]);c->busWrite8(c,storage+84+i,mons[i]);c->busWrite8(c,save()+0x3030+i,mons[i]);}
 c->busWrite8(c,storage+84+19,mons[19]|4);
 setflag(0x860,1);setflag(0x861,1);setflag(0x862,1);setvar(0x4060,3);
 loadmap(MAP_ROUTE101,10,20);loadmap(MAP_ROUTE102,47,10);loadmap(MAP_LITTLEROOT_TOWN,10,16);
 // Write the browser fixture through the real SAVE interaction, before deaths.
 frames(1,8);frames(50,0);for(int i=0;i<6;i++){frames(1,128);frames(15,0);}frames(1,1);frames(80,0);
 for(int i=0;i<1500;i++)tick(i%30==0?1:0);
 void *sram=NULL;size_t size=c->savedataClone(c,&sram);assert(size==131072);
 const char *path=getenv("WEB_SAVE_FIXTURE");if(path){f=fopen(path,"wb");assert(f);assert(fwrite(sram,1,size,f)==size);fclose(f);}free(sram);
 for(int i=0;i<5;i++){frames(1,2);frames(80,0);}assert(idle());
 // Odd, incomplete snapshot is never applied.
 c->busWrite32(c,S_gWebRoom+236,1);c->busWrite32(c,S_gWebRoom+240,c->busRead32(c,S_gWebRoom+284));c->busWrite8(c,S_gWebRoom+244+2,1);
 frames(10,0);assert(!(c->busRead8(c,S_gPlayerParty+19)&16));
 // The real Start menu locks field controls: incoming deaths must wait.
 frames(1,8);frames(50,0);c->busWrite32(c,S_gWebRoom+236,2);frames(30,0);
 assert(c->busRead32(c,S_gWebRoom+276)==0);assert(!(c->busRead8(c,S_gPlayerParty+19)&16));
 frames(1,2);frames(60,0);
 assert(c->busRead32(c,S_gWebRoom+276)==2);assert(c->busRead32(c,S_gWebRoom+280)==3);
 assert(c->busRead16(c,S_gPlayerParty+86)==0);assert(c->busRead8(c,S_gPlayerParty+19)&16);
 storage=c->busRead32(c,S_gPokemonStoragePtr);assert(c->busRead8(c,storage+4+19)&16);assert(c->busRead8(c,save()+0x3030+19)&16);assert(!(c->busRead8(c,storage+84+19)&16));
 assert(c->busRead32(c,S_gWebRoom+40)==0);frames(120,0);assert(c->busRead32(c,S_gWebRoom+280)==3);
 // A command addressed to another save/run cannot kill our survivor.
 c->busWrite32(c,S_gWebRoom+240,c->busRead32(c,S_gWebRoom+284)^1);c->busWrite8(c,S_gWebRoom+244+2,3);c->busWrite32(c,S_gWebRoom+236,4);frames(60,0);
 assert(!(c->busRead8(c,S_gPlayerParty+119)&16));
 c->busWrite32(c,S_gWebRoom+240,c->busRead32(c,S_gWebRoom+284));c->busWrite32(c,S_gWebRoom+236,6);frames(10,0);
 assert(c->busRead32(c,S_gWebRoom+280)==4);assert(c->busRead16(c,S_gPlayerParty+186)==0);
 int title=0;for(int i=0;i<6000;i++){tick(0);if(c->busRead32(c,S_gMain+4)==(S_CB2_InitTitleScreen|1)){title=1;break;}}assert(title);
 puts("PASS: incomplete and wrong-run commands ignored; locked-menu delivery deferred; party/PC/daycare synchronized without echoes; repeated mask idempotent; final party death returns to title");
}
int main(int argc,char **argv){
 assert(argc==4||argc==5);int gender=atoi(argv[3]);mLogSetDefaultLogger(&logger);
 c=mCoreFind(argv[1]);assert(c&&c->init(c));mCoreInitConfig(c,NULL);
 c->setVideoBuffer(c,pixels,240);assert(mCoreLoadFile(c,argv[1]));c->reset(c);frames(300,0);
 if(argc==5&&atoi(argv[4])==5){newGameIntro();c->deinit(c);return 0;}
 c->busWrite8(c,c->busRead32(c,S_gSaveBlock2Ptr)+8,gender);
 c->busWrite32(c,S_gMain+4,S_CB2_NewGame|1);frames(600,0);
 unsigned sb2=c->busRead32(c,S_gSaveBlock2Ptr);c->busWrite8(c,sb2+8,gender);
 if(argc==5){int mode=atoi(argv[4]);if(mode==34)webSoulbond(argv[2]);else if(mode==33)webRoom();else if(mode==32)qolSummary(argv[2]);else if(mode==31)infectionCare(argv[2]);else if(mode==30)birchGift(argv[2]);else if(mode==29)freshOpening();else if(mode==28)mapRedesign();else if(mode==27)soulbond(argv[2]);else if(mode==26)policyReader();else if(mode==25)insurance();else if(mode==24)threshold();else if(mode==23)hms(argv[2]);else if(mode==22)fortree(argv[2]);else if(mode==21)awakening(argv[2]);else if(mode==20)earlyStory(argv[2]);else if(mode>=12&&mode<=18)gym(mode-10,argv[2]);else if(mode==4)steven(argv[2]);else if(mode==3)firstBadge(argv[2]);else rescue(mode);c->deinit(c);return 0;}
 assert(0);
}
