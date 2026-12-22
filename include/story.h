#ifndef GUARD_STORY_H
#define GUARD_STORY_H
struct StoryResumePoint
{
    u8 mapGroup, mapNum;
    s16 x, y;
};
struct StoryDefinition
{
    u16 id, identityVar, checkpointVar, geometryVar, geometryRevision;
    u8 mapGroup, mapNum;
    s16 x, y;
    bool8 legacyIntro;
    bool8 (*followerEnabled)(void);
    void (*resolveWarp)(s8 *, s8 *, s8 *, s8 *, s8 *);
    const u8 *initScript;
    const struct StoryResumePoint *resumePoints;
    u8 resumePointCount;
};
extern const struct StoryDefinition gStoryDefinition;
void StoryInitializeLocation(void);
void StoryCheckRoomCheckpoint(void);
void StoryInitializeFlags(void);
bool8 StoryCanContinue(void);
bool8 StoryPrepareSavedMap(void);
bool8 StoryFollowerEnabled(void);
void StoryNewGameFieldCallback(void);
bool8 StoryTryStartStepScene(void);
void StoryResolveWarp(s8 *mapGroup, s8 *mapNum, s8 *warpId, s8 *x, s8 *y);
#endif
