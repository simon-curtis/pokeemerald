#include "global.h"
#include "web_room.h"
#include "story.h"
#include "event_data.h"
#include "field_screen_effect.h"
#include "overworld.h"
#include "script.h"
#include "constants/vars.h"
#include "../content/generated/campaign.inc"


void StoryInitializeLocation(void)
{
    SetWarpDestination(gStoryDefinition.mapGroup, gStoryDefinition.mapNum,
                       WARP_ID_NONE, gStoryDefinition.x, gStoryDefinition.y);
    WarpIntoMap();
}
void StoryInitializeFlags(void)
{
    VarSet(gStoryDefinition.identityVar, gStoryDefinition.id);
    RunScriptImmediately(gStoryDefinition.initScript);
}
bool8 StoryCanContinue(void)
{
    return VarGet(gStoryDefinition.identityVar) == gStoryDefinition.id;
}
// Content may reshape an outdoor map between releases. Only invalid occupied
// cells are repaired; normal saves retain their exact position and quest state.
// A normal warp reloads object positions as well as the player/camera position.
bool8 StoryPrepareSavedMap(void)
{
    u8 i;
    bool8 geometryChanged = FALSE;
    s16 x = gSaveBlock1Ptr->pos.x;
    s16 y = gSaveBlock1Ptr->pos.y;
    if (gStoryDefinition.geometryVar
        && VarGet(gStoryDefinition.geometryVar) != gStoryDefinition.geometryRevision)
    {
        // Emerald saves nearby metatiles. Do not paint an old landscape over
        // this release's geometry when restoring an otherwise valid position.
        memset(gSaveBlock1Ptr->mapView, 0, sizeof(gSaveBlock1Ptr->mapView));
        VarSet(gStoryDefinition.geometryVar, gStoryDefinition.geometryRevision);
        geometryChanged = TRUE;
    }
    for (i = 0; i < gStoryDefinition.resumePointCount; i++)
    {
        const struct StoryResumePoint *point = &gStoryDefinition.resumePoints[i];
        if (point->mapGroup != gSaveBlock1Ptr->location.mapGroup
            || point->mapNum != gSaveBlock1Ptr->location.mapNum)
            continue;
        if (x >= 0 && y >= 0 && x < gMapHeader.mapLayout->width && y < gMapHeader.mapLayout->height)
        {
            u16 block = gMapHeader.mapLayout->map[y * gMapHeader.mapLayout->width + x];
            u8 j;
            bool8 occupied = FALSE;
            for (j = 0; j < gMapHeader.events->objectEventCount; j++)
                if (gMapHeader.events->objectEvents[j].x == x && gMapHeader.events->objectEvents[j].y == y)
                    occupied = TRUE;
            if (!(block & 0xC00) && (block >> 12) == 3 && !occupied)
            {
                // Refresh moved NPCs and event templates even when the player
                // can keep the same coordinate in the redesigned town.
                if (geometryChanged)
                    SetWarpDestination(point->mapGroup, point->mapNum, WARP_ID_NONE, x, y);
                return geometryChanged;
            }
        }
        SetWarpDestination(point->mapGroup, point->mapNum, WARP_ID_NONE, point->x, point->y);
        return TRUE;
    }
    return FALSE;
}
void StoryNewGameFieldCallback(void) { FieldCB_WarpExitFadeFromBlack(); }
bool8 StoryTryStartStepScene(void) { return FALSE; }
bool8 StoryFollowerEnabled(void)
{
    return gStoryDefinition.followerEnabled && gStoryDefinition.followerEnabled();
}
void StoryResolveWarp(s8 *group, s8 *map, s8 *warp, s8 *x, s8 *y)
{
    if (gStoryDefinition.resolveWarp)
        gStoryDefinition.resolveWarp(group, map, warp, x, y);
}

// Scripts mark arrival without advancing their own story stage. Room grants
// are monotonic, but only accepted for the current local run.
void StoryCheckRoomCheckpoint(void)
{
    u16 checkpoint = gSpecialVar_0x8004;
    if (gStoryDefinition.checkpointVar
        && VarGet(gStoryDefinition.checkpointVar) < checkpoint)
        VarSet(gStoryDefinition.checkpointVar, checkpoint);
    gSpecialVar_Result = !gWebRoom.checkpointRoom
        || (gWebRoom.checkpointRun == gWebRoom.runId
            && gWebRoom.checkpointReleased >= checkpoint);
}
