#include "constants/maps.h"

extern const u8 TownA_EventScript_EngineHook[];
extern const u8 EngineFeature_EventScript_Run[];
extern const u8 EventScript_ResetAllMapFlags[];

bool8 IsHome(void)
{
    return gSaveBlock1Ptr->location.mapGroup == MAP_GROUP(MAP_TOWN_A) && gMapHeader.mapLayoutId == LAYOUT_HOUSE_C;
}

void RunEngineFeature(void)
{
    if (FlagGet(FLAG_SYS_KEPT) && FlagGet(FLAG_RANGE_1 + VarGet(VAR_KEPT)) && !FlagGet(FLAG_RANGE_3) && !FlagGet(FLAG_ALIAS))
        ScriptContext_SetupScript(EngineFeature_EventScript_Run);
    TrainerBattle(TRAINER_RIVAL, LOCALID_TOWN_A_GUIDE, HEAL_LOCATION_TOWN_A, MAPSEC_TOWN_A);
}
