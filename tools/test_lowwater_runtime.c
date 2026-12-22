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
 c->setVideoBuffer(c,pixels,240);assert(mCoreLoadFile(c,argv[1]));c->reset(c);frames(300,0);
 for(int i=0;i<40000;i++){
  unsigned cb=c->busRead32(c,S_gMain+4),key=1;
  if(activeTask(S_Task_NewGameProfile_Input)>=0&&!selected){
   frames(60,0);if(choice==1){frames(1,128);frames(20,0);}selected=1;
  }
  if(cb==(S_CB2_NamingScreen|1)){naming++;if(naming>=60&&naming<80)key=8;}
  tick(i%20<3?key:0);
  if(map()==MAP_LOWWATER_HAVEN&&var(0x40fa)==1&&idle()){arrived=1;break;}
 }
 assert(selected&&naming&&arrived&&var(0x40fb)==2);
 assert(c->busRead8(c,S_gPlayerPartyCount)==0);
 assert(!clockFrames&&!scareFrames&&!hatchFrames&&!lifecycleFrames);
 axisTo(0,19);axisTo(0,18);capture("town-centre");capture("haven");puts("PASS: clean boot into Low Water");fflush(stdout);
 axisTo(0,29);axisTo(1,12);axisTo(0,28);frames(90,64);frames(30,0);
 assert(map()==MAP_LOWWATER_HAVEN&&pos(1)==12);
 axisTo(0,29);axisTo(1,27);axisTo(0,14);capture("station-approach");walkToMap(MAP_LOWWATER_STATION,64);
 axisTo(0,7);axisTo(1,3);axisTo(0,1+choice*2);frames(1,64);frames(20,0);speak();
 finishScene(MAP_LOWWATER_STATION,0x40fa,2);
 assert(c->busRead8(c,S_gPlayerPartyCount)==1);
 speak();finishScene(MAP_LOWWATER_STATION,0x40fa,2);assert(c->busRead8(c,S_gPlayerPartyCount)==1);
 axisTo(0,7);axisTo(1,7);axisTo(0,3);walkToMap(MAP_LOWWATER_HAVEN,128);
 axisTo(1,27);axisTo(0,23);capture("clinic-approach");walkToMap(MAP_LOWWATER_CLINIC,64);
 axisTo(1,4);axisTo(0,1);frames(1,64);frames(20,0);speak();
 finishScene(MAP_LOWWATER_CLINIC,0x40fa,2);
 assert(c->busRead16(c,S_gPlayerParty+86)==c->busRead16(c,S_gPlayerParty+88));
 axisTo(1,6);axisTo(0,3);walkToMap(MAP_LOWWATER_HAVEN,128);
 axisTo(1,27);axisTo(0,29);axisTo(1,12);axisTo(0,28);
 // A connected room with no grant must keep the checkpoint closed.
 c->busWrite32(c,S_gWebRoom+300,1);
 c->busWrite32(c,S_gWebRoom+304,0);
 c->busWrite32(c,S_gWebRoom+308,c->busRead32(c,S_gWebRoom+284));
 frames(1,64);frames(20,0);speak();finishScene(MAP_LOWWATER_HAVEN,0x40fa,2);
 assert(var(0x40f9)==1&&pos(1)==12);
 c->busWrite32(c,S_gWebRoom+304,1);
 c->busWrite32(c,S_gWebRoom+308,c->busRead32(c,S_gWebRoom+284)^1);
 speak();finishScene(MAP_LOWWATER_HAVEN,0x40fa,2); // Stale run cannot authorize.
 c->busWrite32(c,S_gWebRoom+308,c->busRead32(c,S_gWebRoom+284));
 speak();finishScene(MAP_LOWWATER_NORTHTRACK,0x40fa,2);
 frames(150,0);capture("track");axisTo(1,19);capture("woodland-bend");axisTo(1,10);axisTo(0,17);capture("shelter-approach");walkToMap(MAP_LOWWATER_SHELTER,64);
 axisTo(1,4);axisTo(0,1);frames(1,64);frames(20,0);speak();finishScene(MAP_LOWWATER_SHELTER,0x40fa,2);
 axisTo(1,6);axisTo(0,8);axisTo(1,4);frames(1,64);frames(20,0);speak();
 finishScene(MAP_LOWWATER_SHELTER,0x40fa,3);capture("shelter");
 speak();finishScene(MAP_LOWWATER_SHELTER,0x40fa,3);
 axisTo(1,6);axisTo(0,3);walkToMap(MAP_LOWWATER_NORTHTRACK,128);
 axisTo(0,9);axisTo(1,26);walkToMap(MAP_LOWWATER_HAVEN,128);
 axisTo(0,29);axisTo(1,27);axisTo(0,18);frames(1,64);frames(20,0);speak();
 finishScene(MAP_LOWWATER_HAVEN,0x40fa,3);
 assert(var(0x40f9)==2);
 c->busWrite32(c,S_gWebRoom+304,2);
 speak();finishScene(MAP_LOWWATER_HAVEN,0x40fa,4);capture("report");
 c->busWrite32(c,S_gWebRoom+300,0);
 puts("PASS: both story gates wait; stale-run grant rejected; current-run grants open them");
 speak();finishScene(MAP_LOWWATER_HAVEN,0x40fa,4);
 puts("PASS: partner gate, one starter, clinic, patrol shelter battle, evidence, return/report and repeat interactions");fflush(stdout);
 axisTo(1,28);axisTo(0,7);axisTo(1,20);axisTo(0,11);axisTo(1,11);axisTo(0,7);walkToMap(MAP_LOWWATER_WESTHOUSE,64);
 axisTo(1,6);axisTo(0,3);walkToMap(MAP_LOWWATER_HAVEN,128);
 axisTo(0,11);axisTo(1,19);axisTo(0,5);walkToMap(MAP_LOWWATER_LODGING,64);
 axisTo(1,6);axisTo(0,3);walkToMap(MAP_LOWWATER_HAVEN,128);
 axisTo(0,7);axisTo(1,28);axisTo(0,18);axisTo(1,27);
 puts("PASS: both residential homes enter and return to their own doors");

 frames(1,8);frames(50,0);
 for(int i=0;i<4;i++){frames(1,128);frames(15,0);}frames(1,1);frames(80,0);
 for(int i=0;i<1500;i++)tick(i%30==0?1:0);
 for(int i=0;i<4;i++){frames(1,2);frames(40,0);}
 c->reset(c);frames(300,0);int resumed=0,oldView=0;
 for(int i=0;i<16000;i++){
  if(!oldView&&c->busRead32(c,S_gMain+4)==(S_CB2_ContinueSavedGame|1)){
   for(int j=0;j<256;j++)c->busWrite16(c,save()+0x34+j*2,0x3001);
   setvar(0x40f8,2);oldView=1;
  }
  tick(i%20<3?1:0);if(map()==MAP_LOWWATER_HAVEN&&var(0x40fa)==4&&idle()){resumed=1;break;}
 }
 assert(resumed&&c->busRead8(c,S_gPlayerPartyCount)==1);
 assert(oldView&&var(0x40f8)==3);
 unsigned grid=c->busRead32(c,S_gBackupMapLayout+8),width=c->busRead32(c,S_gBackupMapLayout);
 assert(c->busRead16(c,grid+2*((24+7)*width+23+7))&0xc00); // New clinic survives old cached ground.
 assert(pos(0)==18&&pos(1)==27); // Valid saves retain their exact position.
 // Simulate a prior release's saved coordinate in what is now the clinic footprint.
 // Enter through Continue so the real player, camera and objects are rebuilt.
 c->reset(c);frames(300,0);int migrated=0;resumed=0;
 for(int i=0;i<16000;i++){
  if(!migrated&&c->busRead32(c,S_gMain+4)==(S_CB2_ContinueSavedGame|1)){
   c->busWrite16(c,save(),23);c->busWrite16(c,save()+2,24);migrated=1;
   for(int j=0;j<256;j++)c->busWrite16(c,save()+0x34+j*2,0x3001);
   setvar(0x40f8,2);
  }
  tick(i%20<3?1:0);
  if(migrated&&map()==MAP_LOWWATER_HAVEN&&var(0x40fa)==4&&idle()){resumed=1;break;}
 }
 assert(migrated&&resumed&&pos(0)==18&&pos(1)==27);
 assert(c->busRead8(c,S_gPlayerPartyCount)==1&&var(0x40f9)==2);
 axisTo(0,19);axisTo(0,18);
 puts("PASS: valid save location retained; obsolete building coordinate safely resumes with party and story intact");
 // An archived Returns identity must be rejected, not loaded into this world.
 setvar(0x40fb,1);frames(60,0);frames(1,8);frames(50,0);
 for(int i=0;i<4;i++){frames(1,128);frames(15,0);}frames(1,1);frames(80,0);
 for(int i=0;i<1500;i++)tick(i%30==0?1:0);
 c->reset(c);frames(300,0);int rejected=0;
 for(int i=0;i<16000;i++){tick(i%20<3?1:0);if(activeTask(S_Task_WaitForSaveFileErrorWindow)>=0){rejected=1;break;}assert(!idle());}
 assert(rejected);puts("PASS: save/reload; Returns identity rejected; no legacy intro scenes");
 c->deinit(c);return 0;
}
