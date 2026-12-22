#include "global.h"
#include "event_data.h"
#include "field_screen_effect.h"
#include "main.h"
#include "new_game.h"
#include "overworld.h"
#include "play_time.h"
#include "script_pokemon_util.h"
#include "test_start.h"
#include "constants/items.h"

static void ApplySetting(const struct TestStartSetting *setting)
{
    switch (setting->kind)
    {
    case TEST_START_FLAG:
        if (setting->value)
            FlagSet(setting->id);
        else
            FlagClear(setting->id);
        break;
    case TEST_START_VAR:
        VarSet(setting->id, setting->value);
        break;
    case TEST_START_MON:
        ScriptGiveMon(setting->id, setting->value, ITEM_NONE, 0, 0, 0);
        break;
    }
}

void CB2_NewTestGame(void)
{
    u32 i;

    NewGameInitData();
    for (i = 0; i < gTestStart.settingCount; i++)
        ApplySetting(&gTestStart.settings[i]);

    ResetInitialPlayerAvatarState();
    SetInitialPlayerDirection(gTestStart.facing);
    PlayTimeCounter_Start();
    SetWarpDestination(gTestStart.mapGroup, gTestStart.mapNum, WARP_ID_NONE, gTestStart.x, gTestStart.y);
    WarpIntoMap();
    gFieldCallback = FieldCB_WarpExitFadeFromBlack;
    SetMainCallback2(CB2_LoadMap);
}
