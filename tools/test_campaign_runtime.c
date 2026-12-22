#include "campaign_symbols.h"
#include <assert.h>
#include <mgba/core/core.h>
#include <mgba/core/log.h>
#include <stdio.h>
#include <stdlib.h>
static struct mCore *c;
static unsigned pixels[240*160];
static unsigned frame,scareFrames,hatchFrames,lifecycleFrames,clockFrames;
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
 unsigned cb=c->busRead32(c,S_gMain+4);
 if(cb==(S_CB2_DownstairsScare|1))scareFrames++;
 if(cb==(S_CB2_EggHatch|1))hatchFrames++;
 if(cb==(S_CB2_BirchLifecycle|1))lifecycleFrames++;
 if(cb==(S_CB2_WallClock|1))clockFrames++;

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
static void capture(const char *suffix){
 const char *prefix=getenv("CAMPAIGN_CAPTURE");if(!prefix)return;
 char path[512];snprintf(path,sizeof(path),"%s-%s.ppm",prefix,suffix);
 FILE *f=fopen(path,"wb");assert(f);fprintf(f,"P6\n240 160\n255\n");
 for(int i=0;i<240*160;i++){unsigned p=pixels[i];fputc(p&255,f);fputc((p>>8)&255,f);fputc((p>>16)&255,f);}fclose(f);
}

static void speak(void){ frames(1,1); frames(25,0); }
int main(int argc,char **argv){
 assert(argc==3);int choice=atoi(argv[2]),naming=0,arrived=0,selected=0;
 mLogSetDefaultLogger(&logger);c=mCoreFind(argv[1]);assert(c&&c->init(c));mCoreInitConfig(c,NULL);
 c->setVideoBuffer(c,pixels,240);assert(mCoreLoadFile(c,argv[1]));
 const char *oldSave=getenv("CAMPAIGN_OLD_SAVE");
 if(oldSave){
  assert(mCoreLoadSaveFile(c,oldSave,true));c->reset(c);frames(300,0);
  int resumed=0;
  for(int i=0;i<16000;i++){tick(i%20<3?1:0);if(map()==MAP_RETURNS_HUSHWELL&&var(0x40fa)==5&&idle()){resumed=1;break;}}
  fprintf(stderr,"Old save: resumed=%d map=%x stage=%u identity=%u party=%u\n",resumed,map(),var(0x40fa),var(0x40fb),c->busRead8(c,S_gPlayerPartyCount));
  assert(resumed&&c->busRead8(c,S_gPlayerPartyCount)==1);
  axisTo(1,10);axisTo(0,29);walkToMap(MAP_RETURNS_EXITROAD,64);
  axisTo(1,10);axisTo(0,21);walkToMap(MAP_RETURNS_REGISTRY,64);
  puts("PASS: published Chapter 1 save resumes and enters the new address office");
  c->deinit(c);return 0;
 }
 c->reset(c);frames(300,0);
 for(int i=0;i<40000;i++){
  unsigned cb=c->busRead32(c,S_gMain+4),key=1;
  if(activeTask(S_Task_NewGameProfile_Input)>=0&&!selected){
   frames(60,0);if(choice==1){frames(1,128);frames(20,0);}selected=1;capture("profile");
  }
  if(cb==(S_CB2_NamingScreen|1)){naming++;if(naming>=60&&naming<80)key=8;}
  tick(i%20<3?key:0);
  if(map()==MAP_RETURNS_HUSHWELL&&var(0x40fa)==1&&idle()){arrived=1;break;}
 }
 capture("arrival");
 printf("Boot: profile=%d naming=%d arrived=%d map=%x pos=%d,%d cb=%x\n",selected,naming,arrived,map(),pos(0),pos(1),c->busRead32(c,S_gMain+4));fflush(stdout);
 assert(selected&&naming&&arrived&&var(0x40fb)==1);assert(c->busRead8(c,S_gPlayerPartyCount)==0);
 assert(!clockFrames&&!scareFrames&&!hatchFrames&&!lifecycleFrames);
 assert(var(0x4092)==0&&var(0x4060)==0); // Old campaign never initialized.
 axisTo(0,13);axisTo(1,10);axisTo(0,28);axisTo(1,11);axisTo(0,29);frames(90,64);frames(30,0);
 assert(map()==MAP_RETURNS_HUSHWELL&&pos(1)==11); // Exit is physically gated.
 axisTo(0,28);axisTo(1,10);axisTo(0,13);axisTo(1,11);axisTo(0,10);walkToMap(MAP_RETURNS_DEPOT,64);capture("depot");
 printf("Depot landed %d,%d\n",pos(0),pos(1));fflush(stdout);
 axisTo(0,7);axisTo(1,3);axisTo(0,1+choice*2);frames(1,64);frames(20,0);speak();
 finishScene(MAP_RETURNS_DEPOT,0x40fa,2);assert(c->busRead8(c,S_gPlayerPartyCount)==1);
 speak();finishScene(MAP_RETURNS_DEPOT,0x40fa,2);assert(c->busRead8(c,S_gPlayerPartyCount)==1);
 axisTo(0,7);axisTo(1,7);axisTo(0,3);walkToMap(MAP_RETURNS_HUSHWELL,128);
 axisTo(1,11);axisTo(0,13);axisTo(1,23);axisTo(0,29);walkToMap(MAP_RETURNS_STORE,64);
 capture("store");axisTo(0,8);axisTo(1,4);frames(1,64);frames(20,0);speak();
 int battle=0,done=0;
 for(int i=0;i<30000;i++){
  if(c->busRead16(c,S_gBattleMons+0x58)==288)battle=1;
  tick(i%20<3?1:0);
  if(map()==MAP_RETURNS_STORE&&var(0x40fa)==3&&idle()){done=1;break;}
 }
 printf("Parcel: battle=%d done=%d stage=%u map=%x\n",battle,done,var(0x40fa),map());fflush(stdout);assert(done);
 axisTo(1,6);axisTo(0,3);walkToMap(MAP_RETURNS_HUSHWELL,128);
 axisTo(1,23);axisTo(0,10);axisTo(1,19);frames(1,32);frames(20,0);speak();finishScene(MAP_RETURNS_HUSHWELL,0x40fa,4);
 assert(flag(0x1de));axisTo(0,13);axisTo(1,10);axisTo(0,29);walkToMap(MAP_RETURNS_EXITROAD,64);capture("road");
 axisTo(1,8);frames(1,64);frames(20,0);speak();finishScene(MAP_RETURNS_EXITROAD,0x40fa,5);
 // Recover the address and travel to the missing city using ordinary input.
 axisTo(1,13);axisTo(0,15);frames(1,64);frames(20,0);speak();
 finishScene(MAP_RETURNS_EXITROAD,0x40fa,5); // Cannot collect before asking.
 axisTo(0,17);axisTo(1,10);axisTo(0,21);walkToMap(MAP_RETURNS_REGISTRY,64);
 axisTo(1,4);axisTo(0,1);frames(1,64);frames(20,0);speak();
 finishScene(MAP_RETURNS_REGISTRY,0x40fa,6);capture("registry");
 axisTo(1,6);axisTo(0,3);walkToMap(MAP_RETURNS_EXITROAD,128);
 axisTo(1,13);axisTo(0,11);axisTo(1,19);axisTo(0,12);frames(1,64);frames(20,0);speak();
 finishScene(MAP_RETURNS_EXITROAD,0x40fa,6);
 // Rest preserves the existing living party, then the quest battle is winnable.
 assert(c->busRead16(c,S_gPlayerParty+86)==c->busRead16(c,S_gPlayerParty+88));
 axisTo(0,11);axisTo(1,13);axisTo(0,15);frames(1,64);frames(20,0);speak();
 finishScene(MAP_RETURNS_EXITROAD,0x40fa,7);
 speak();finishScene(MAP_RETURNS_EXITROAD,0x40fa,7); // No duplicate battle.
 axisTo(0,17);axisTo(1,10);axisTo(0,21);walkToMap(MAP_RETURNS_REGISTRY,64);
 axisTo(1,4);axisTo(0,1);frames(1,64);frames(20,0);speak();
 finishScene(MAP_RETURNS_ABSENTIA,0x40fa,8);capture("absentia");
 axisTo(1,8);axisTo(0,10);frames(1,64);frames(20,0);speak();
 finishScene(MAP_RETURNS_ABSENTIA,0x40fa,8);
 axisTo(0,9);axisTo(1,20);walkToMap(MAP_RETURNS_EXITROAD,128);
 // Older chapter NPCs must not roll back later progress.
 axisTo(1,8);frames(1,64);frames(20,0);speak();finishScene(MAP_RETURNS_EXITROAD,0x40fa,8);
 axisTo(1,20);walkToMap(MAP_RETURNS_HUSHWELL,128);assert(var(0x40fa)==8);
 puts("PASS: address prerequisite, rest, second battle, city arrival/return and no quest rollback");
 assert(!clockFrames&&!scareFrames&&!hatchFrames&&!lifecycleFrames);
 puts("PASS: clean boot, profile/name, partner, building returns, parcel battle, gate opens, road and return; no old introduction");
 // Persist through the real SAVE UI and reload via CONTINUE.
 frames(1,8);frames(50,0);
 for(int i=0;i<4;i++){frames(1,128);frames(15,0);}frames(1,1);frames(80,0);
 for(int i=0;i<1500;i++)tick(i%30==0?1:0);
 for(int i=0;i<4;i++){frames(1,2);frames(40,0);}
 void *sram=NULL;size_t size=c->savedataClone(c,&sram);assert(size==131072);
 const char *path=getenv("WEB_SAVE_FIXTURE");if(path){FILE *f=fopen(path,"wb");assert(f);assert(fwrite(sram,1,size,f)==size);fclose(f);}free(sram);
 c->reset(c);frames(300,0);int resumed=0;
 for(int i=0;i<16000;i++){tick(i%20<3?1:0);if(map()==MAP_RETURNS_HUSHWELL&&var(0x40fa)==8&&idle()){resumed=1;break;}}
 assert(resumed&&flag(0x1de)&&c->busRead8(c,S_gPlayerPartyCount)==1);
 // Deliberately create a foreign campaign save; the ordinary Continue path must reject it.
 setvar(0x40fb,0);frames(60,0);frames(1,8);frames(50,0);
 for(int i=0;i<4;i++){frames(1,128);frames(15,0);}frames(1,1);frames(80,0);
 for(int i=0;i<1500;i++)tick(i%30==0?1:0);
 c->reset(c);frames(300,0);int rejected=0;
 for(int i=0;i<16000;i++){tick(i%20<3?1:0);if(activeTask(S_Task_WaitForSaveFileErrorWindow)>=0){rejected=1;capture("wrong-save");break;}assert(!idle());}
 assert(rejected);puts("PASS: real save/reload retains quest and party; foreign story save rejected by CONTINUE");
 c->deinit(c);return 0;
}
