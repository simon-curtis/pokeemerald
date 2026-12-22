#include "global.h"
#include "story.h"
#include "story_opening.h"
#include "event_data.h"
#include "event_scripts.h"
#include "field_effect.h"
#include "field_screen_effect.h"
#include "overworld.h"
#include "script.h"

// Authored campaign adapter. Engine services must not contain campaign map IDs
// or scene-state decisions; the new opening replaces policy here and in data.
void LegacyStoryInitializeLocation(void)
{
    SetWarpDestination(MAP_GROUP(STORY_HOME_MAP), MAP_NUM(STORY_HOME_MAP), WARP_ID_NONE, STORY_START_X, STORY_START_Y);
    WarpIntoMap();
}

void LegacyStoryNewGameFieldCallback(void)
{
    FieldCB_WarpExitFadeFromBlack();
}

bool8 LegacyStoryTryStartStepScene(void)
{
    return FALSE;
}

void LegacyStoryResolveWarp(s8 *mapGroup, s8 *mapNum, s8 *warpId, s8 *x, s8 *y)
{
    // The rival's front door takes one excursion to the crater, then behaves normally.
    if ((*mapGroup) == MAP_GROUP(MAP_LITTLEROOT_TOWN) && (*mapNum) == MAP_NUM(MAP_LITTLEROOT_TOWN)
        && !FlagGet(FLAG_VISITED_VOLCANO_HOUSE)
        && ((gSaveBlock2Ptr->playerGender == MALE
             && gSaveBlock1Ptr->location.mapGroup == MAP_GROUP(MAP_LITTLEROOT_TOWN_MAYS_HOUSE_1F)
             && gSaveBlock1Ptr->location.mapNum == MAP_NUM(MAP_LITTLEROOT_TOWN_MAYS_HOUSE_1F))
            || (gSaveBlock2Ptr->playerGender == FEMALE
                && gSaveBlock1Ptr->location.mapGroup == MAP_GROUP(MAP_LITTLEROOT_TOWN_BRENDANS_HOUSE_1F)
                && gSaveBlock1Ptr->location.mapNum == MAP_NUM(MAP_LITTLEROOT_TOWN_BRENDANS_HOUSE_1F))))
    {
        FlagSet(FLAG_VISITED_VOLCANO_HOUSE);
        (*mapGroup) = MAP_GROUP(MAP_VOLCANO_HOUSE);
        (*mapNum) = MAP_NUM(MAP_VOLCANO_HOUSE);
        (*warpId) = WARP_ID_NONE;
        (*x) = 11;
        (*y) = 11;
    }
    else if (gSaveBlock1Ptr->location.mapGroup == MAP_GROUP(MAP_VOLCANO_HOUSE)
             && gSaveBlock1Ptr->location.mapNum == MAP_NUM(MAP_VOLCANO_HOUSE)
             && gSaveBlock2Ptr->playerGender == FEMALE)
    {
        (*mapGroup) = MAP_GROUP(MAP_LITTLEROOT_TOWN_BRENDANS_HOUSE_1F);
        (*mapNum) = MAP_NUM(MAP_LITTLEROOT_TOWN_BRENDANS_HOUSE_1F);
        (*warpId) = 1;
    }
}

bool8 LegacyStoryFollowerEnabled(void)
{
    return gSaveBlock1Ptr->location.mapGroup == MAP_GROUP(STORY_HOME_MAP)
        && gSaveBlock1Ptr->location.mapNum == MAP_NUM(STORY_HOME_MAP);
}

void StartPointlessRoute101Flight(void)
{
    StartScriptedFlight(0, -1);
}
