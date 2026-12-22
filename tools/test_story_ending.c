// Full emulator smoke test of Hall of Fame -> credits, with a synthetic party.
#include "follower_test_symbols.h"
#include <assert.h>
#include <mgba/core/core.h>
#include <mgba/core/log.h>
#include <stdio.h>
static struct mCore *c;
static unsigned pixels[240*160];
static void quiet(struct mLogger *l,int cat,enum mLogLevel level,const char *fmt,va_list args) {}
static struct mLogger logger={.log=quiet};
static void frames(int n) { while(n--) c->runFrame(c); }
#if START_LEAGUE
// Observe the real menu and issue controller input; never replace battle logic.
static unsigned leagueKeys(int frame) {
 unsigned sb=c->busRead32(c,S_gSaveBlock1Ptr);
 unsigned map=c->busRead8(c,sb+5)|(c->busRead8(c,sb+4)<<8);
 unsigned keys=frame%20<3?1:0;
 if(c->busRead32(c,S_gMain+4)==(S_CB2_Overworld|1)) {
  unsigned obj=S_gObjectEvents+36*c->busRead8(c,S_gPlayerAvatar+5);
  int x=(short)c->busRead16(c,obj+0x10)-7;
  int y=(short)c->busRead16(c,obj+0x12)-7;
  int rooms[]={LEAGUE_SIDNEYS_ROOM,LEAGUE_PHOEBES_ROOM,LEAGUE_GLACIAS_ROOM,LEAGUE_DRAKES_ROOM};
  if(map==LEAGUE_POKEMON_LEAGUE_1F) return keys|(x<9?16:x>9?32:64);
  for(int r=0;r<4;r++) if(map==rooms[r]) {
   unsigned flag=0x4fb+r;
   int won=!!(c->busRead8(c,sb+0x1270+flag/8)&(1<<(flag%8)));
   if(!won) return keys|64;
   return keys|(y>3?(x>5?32:64):(x<6?16:64));
  }
  if(map==LEAGUE_CHAMPIONS_ROOM) return keys|64;
  if(map==LEAGUE_HALL1||map==LEAGUE_HALL2||map==LEAGUE_HALL3||map==LEAGUE_HALL4||map==LEAGUE_HALL5)
   return keys|(x<5?16:x>5?32:64);
 } else if(c->busRead32(c,S_gBattlerControllerFuncs)==(S_HandleInputChooseMove|1)) {
  unsigned enemy=S_gBattleMons+0x58;
  unsigned a=c->busRead8(c,enemy+0x21),b=c->busRead8(c,enemy+0x22);
  int desired=0; // Psychic; other slots are Surf, Thunderbolt and Ice Beam.
  if(a==17||b==17) desired=1; // Dark is immune to Psychic.
  if(a==11||b==11) desired=2; // Water.
  if(a==16||b==16||a==12||b==12||a==4||b==4) desired=3; // Dragon/Grass/Ground.
  if(!c->busRead8(c,S_gBattleMons+0x24+desired))
   for(int m=0;m<4;m++) if(c->busRead8(c,S_gBattleMons+0x24+m)) {desired=m;break;}
  int cursor=c->busRead8(c,S_gMoveSelectionCursor);
  unsigned press=1;
  if((cursor^desired)&1) press=(desired&1)?16:32;
  else if((cursor^desired)&2) press=(desired&2)?128:64;
  return frame%20<3?press:0;
 }
 return keys;
}
#endif
int main(int argc,char **argv) {
 assert(argc==3);mLogSetDefaultLogger(&logger);
 c=mCoreFind(argv[1]);assert(c&&c->init(c));mCoreInitConfig(c,NULL);
 c->setVideoBuffer(c,pixels,240);assert(mCoreLoadFile(c,argv[1]));c->reset(c);frames(300);
 c->busWrite32(c,S_gMain+4,S_CB2_NewGame|1);frames(600);
 FILE *f=fopen(argv[2],"rb");assert(f);
 for(int i=0;i<600;i++){int b=fgetc(f);assert(b!=EOF);c->busWrite8(c,S_gPlayerParty+i,b);}fclose(f);
 c->busWrite8(c,S_gPlayerPartyCount,1);
 unsigned sb=c->busRead32(c,S_gSaveBlock1Ptr);
 c->busWrite8(c,sb+4,ENDING_MAP_GROUP);c->busWrite8(c,sb+5,ENDING_MAP_NUM);c->busWrite8(c,sb+6,255);
 c->busWrite16(c,sb,START_CHAMPION?6:7);c->busWrite16(c,sb+2,START_CHAMPION?12:16);
#if START_LEAGUE
 c->busWrite16(c,sb,9);c->busWrite16(c,sb+2,4);
#endif
 if(START_CHAMPION){
  int flags[]={0x398,0x399,0x867,0x868,0x869,0x86a,0x86b,0x86c,0x86d,0x86e};
  for(int i=0;i<10;i++){unsigned a=sb+0x1270+flags[i]/8;c->busWrite8(c,a,c->busRead8(c,a)|(1<<(flags[i]%8)));}
 }
 c->busWrite32(c,S_gFieldCallback,S_FieldCB_WarpExitFadeFromBlack|1);c->busWrite32(c,S_gFieldCallback2,0);
 c->busWrite32(c,S_gMain+4,S_CB2_LoadMap|1);
#if START_ELITE
 // Public save layout: VAR_ELITE_4_STATE is variable 0x409C.
 c->busWrite16(c,sb+0x139c+2*0x9c,ELITE_INDEX);
 frames(180);
 int won=0,exited=0;
 for(int i=0;i<50000;i++){
  sb=c->busRead32(c,S_gSaveBlock1Ptr);
  unsigned flag=0x4fb+ELITE_INDEX;
  won=!!(c->busRead8(c,sb+0x1270+flag/8)&(1<<(flag%8)));
  if(won&&c->busRead8(c,sb+4)==NEXT_MAP_GROUP&&c->busRead8(c,sb+5)==NEXT_MAP_NUM){exited=1;break;}
  unsigned keys=(i%20<3)?1:0;
  if(c->busRead32(c,S_gMain+4)==(S_CB2_Overworld|1)){
   unsigned obj=S_gObjectEvents+36*c->busRead8(c,S_gPlayerAvatar+5);
   int x=(short)c->busRead16(c,obj+0x10)-7;
   int y=(short)c->busRead16(c,obj+0x12)-7;
   if(!won) keys|=64; // Approach and speak to the trainer.
   else if(y>3) keys|=(x>5?32:64); // Pass the trainer on the left.
   else keys|=(x<6?16:64); // Rejoin the central aisle and take the exit.
  }
  c->setKeys(c,keys);c->runFrame(c);
 }
 printf("Elite checkpoint %d: defeated=%d exit=%d outcome=%d\n",ELITE_INDEX,won,exited,c->busRead8(c,S_gBattleOutcome));fflush(stdout);
 assert(won&&exited&&c->busRead8(c,S_gBattleOutcome)==1);
 puts("PASS: Elite Four battle, victory flag and opened exit traversal");
 c->deinit(c);return 0;
#endif
 int hall=0,credits=0;
#if START_LEAGUE
 unsigned leagueWins=0,lastMap=~0u;
#endif
 for(int i=0;i<(START_LEAGUE?240000:50000);i++){
#if START_LEAGUE
  sb=c->busRead32(c,S_gSaveBlock1Ptr);
  unsigned map=c->busRead8(c,sb+5)|(c->busRead8(c,sb+4)<<8);
  if(map!=lastMap) {
   printf("League map=%04x frame=%d HP=%u\n",map,i,c->busRead16(c,S_gPlayerParty+86));fflush(stdout);
   lastMap=map;
  }
  for(int r=0;r<4;r++) {
   unsigned flag=0x4fb+r;
   if(!(leagueWins&(1<<r))&&(c->busRead8(c,sb+0x1270+flag/8)&(1<<(flag%8)))) {
    assert(c->busRead8(c,S_gBattleOutcome)==1);
    leagueWins|=1<<r;
    printf("League victory %d frame=%d HP=%u\n",r,i,c->busRead16(c,S_gPlayerParty+86));fflush(stdout);
   }
  }
  c->setKeys(c,hall?((i%20<3)?1:0):leagueKeys(i));
#else
  c->setKeys(c,(i%20<3)?1:0);
#endif
  c->runFrame(c);
  unsigned cb=c->busRead32(c,S_gMain+4);
  if(cb==(S_CB2_HallOfFame|1)) hall=1;
  if(cb==(S_CB2_Credits|1)){credits=1;break;}
 }
 printf("Hall of Fame=%d credits=%d callback=%x\n",hall,credits,c->busRead32(c,S_gMain+4));fflush(stdout);
 assert(hall&&credits);
#if START_LEAGUE
 // Hall of Fame deliberately clears the Elite Four flags for future challenges.
 // Require observing each victory before that reset, not flags surviving credits.
 assert(leagueWins==15);
 puts("Continuous League cleared with the original party and no injected recovery");
#endif
 if(START_CHAMPION) assert(c->busRead8(c,S_gBattleOutcome)==1);
 sb=c->busRead32(c,S_gSaveBlock1Ptr);
 assert(c->busRead8(c,sb+0x1270+GAME_CLEAR_FLAG/8)&(1<<(GAME_CLEAR_FLAG%8)));
 int end=0,title=0;
 for(int i=0;i<50000;i++){
  c->setKeys(c,(i%20<3)?1:0);c->runFrame(c);
  for(int t=0;t<16;t++)
   if(c->busRead8(c,S_gTasks+t*40+4)&&c->busRead32(c,S_gTasks+t*40)==(S_Task_CreditsTheEnd6|1)) end=1;
  if(end&&c->busRead32(c,S_gMain+4)==(S_CB2_InitTitleScreen|1)){title=1;break;}
 }
 printf("THE END=%d title=%d\n",end,title);fflush(stdout);
 assert(end&&title);
 puts("PASS: Hall of Fame, game-clear flag, full credits, THE END and return to title");
 c->deinit(c);return 0;
}
