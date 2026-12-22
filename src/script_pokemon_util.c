#include "global.h"
#include "battle.h"
#include "battle_gfx_sfx_util.h"
#include "berry.h"
#include "data.h"
#include "daycare.h"
#include "decompress.h"
#include "event_data.h"
#include "evolution_scene.h"
#include "field_weather.h"
#include "international_string_util.h"
#include "link.h"
#include "link_rfu.h"
#include "main.h"
#include "menu.h"
#include "money.h"
#include "overworld.h"
#include "palette.h"
#include "party_menu.h"
#include "pokedex.h"
#include "pokemon.h"
#include "random.h"
#include "script.h"
#include "sprite.h"
#include "string_util.h"
#include "task.h"
#include "tv.h"
#include "constants/field_weather.h"
#include "constants/items.h"
#include "constants/region_map_sections.h"
#include "constants/battle_frontier.h"

static void CB2_ReturnFromChooseHalfParty(void);
static void CB2_ReturnFromChooseBattleFrontierParty(void);

struct PokemonCenterRates
{
    u16 consultation;
    u16 perHP;
    u16 perStatus;
};

static const struct PokemonCenterRates sRuralCenterRates = {25, 5, 100};
static const struct PokemonCenterRates sTownCenterRates = {50, 10, 200};
static const struct PokemonCenterRates sCityCenterRates = {100, 15, 300};
static const u8 sText_CenterConsultation[] = _("Consultation: ¥");
static const u8 sText_CenterHPCharge[] = _("\nHP treatment: ¥");

static const struct PokemonCenterRates *GetPokemonCenterRates(void)
{
    switch (GetCurrentRegionMapSectionId())
    {
    case MAPSEC_LITTLEROOT_TOWN:
    case MAPSEC_OLDALE_TOWN:
    case MAPSEC_DEWFORD_TOWN:
    case MAPSEC_LAVARIDGE_TOWN:
    case MAPSEC_FALLARBOR_TOWN:
    case MAPSEC_VERDANTURF_TOWN:
    case MAPSEC_PACIFIDLOG_TOWN:
    case MAPSEC_FORTREE_CITY:
        return &sRuralCenterRates;
    case MAPSEC_RUSTBORO_CITY:
    case MAPSEC_SLATEPORT_CITY:
    case MAPSEC_MAUVILLE_CITY:
    case MAPSEC_LILYCOVE_CITY:
    case MAPSEC_EVER_GRANDE_CITY:
    case MAPSEC_BATTLE_FRONTIER:
        return &sCityCenterRates;
    default: // Petalburg, Mossdeep, Sootopolis and facilities outside towns.
        return &sTownCenterRates;
    }
}

// The bill only includes treatment that living, non-egg Pokemon can receive.
// A consultation is charged even when the party only needs PP restored.
static u32 GetPokemonCenterBill(u32 *hpCharge, u32 *statusCharge)
{
    u32 i;
    const struct PokemonCenterRates *rates = GetPokemonCenterRates();
    *hpCharge = 0;
    *statusCharge = 0;
    for (i = 0; i < gPlayerPartyCount; i++)
    {
        struct Pokemon *mon = &gPlayerParty[i];
        u32 hp, maxHP;
        if (!mon->box.hasSpecies || mon->box.isEgg || mon->box.isDead)
            continue;
        hp = GetMonData(mon, MON_DATA_HP);
        maxHP = GetMonData(mon, MON_DATA_MAX_HP);
        if (maxHP > hp)
            *hpCharge += (maxHP - hp) * rates->perHP;
        if (GetMonData(mon, MON_DATA_STATUS) != 0)
            *statusCharge += rates->perStatus;
        if (MonHasActiveInfection(mon))
            *statusCharge += rates->perStatus;
    }
    return rates->consultation + *hpCharge + *statusCharge;
}

void BufferPokemonCenterBill(void)
{
    u32 hpCharge, statusCharge;
    u32 total = GetPokemonCenterBill(&hpCharge, &statusCharge);
    u8 *end = StringCopy(gStringVar1, sText_CenterConsultation);
    end = ConvertIntToDecimalStringN(end, GetPokemonCenterRates()->consultation, STR_CONV_MODE_LEFT_ALIGN, 6);
    end = StringCopy(end, sText_CenterHPCharge);
    ConvertIntToDecimalStringN(end, hpCharge, STR_CONV_MODE_LEFT_ALIGN, 6);
    ConvertIntToDecimalStringN(gStringVar2, statusCharge, STR_CONV_MODE_LEFT_ALIGN, 6);
    ConvertIntToDecimalStringN(gStringVar3, total, STR_CONV_MODE_LEFT_ALIGN, 6);
}

bool8 TryPayPokemonCenterBill(void)
{
    u32 hpCharge, statusCharge;
    u32 total = GetPokemonCenterBill(&hpCharge, &statusCharge);
    if (!IsEnoughMoney(&gSaveBlock1Ptr->money, total))
        return FALSE;
    RemoveMoney(&gSaveBlock1Ptr->money, total);
    return TRUE;
}

void CheckForPartyWipe(void)
{
    if (IsPlayerPartyDead())
        DoSoftReset();
}

void HealPlayerParty(void)
{
    u8 i, j;
    u8 ppBonuses;
    u8 arg[4];

    // restore HP.
    for(i = 0; i < gPlayerPartyCount; i++)
    {
        u16 maxHP;
        if (gPlayerParty[i].box.isDead)
            continue;
        maxHP = GetMonData(&gPlayerParty[i], MON_DATA_MAX_HP);
        arg[0] = maxHP;
        arg[1] = maxHP >> 8;
        SetMonData(&gPlayerParty[i], MON_DATA_HP, arg);
        ppBonuses = GetMonData(&gPlayerParty[i], MON_DATA_PP_BONUSES);

        // restore PP.
        for(j = 0; j < MAX_MON_MOVES; j++)
        {
            arg[0] = CalculatePPWithBonus(GetMonData(&gPlayerParty[i], MON_DATA_MOVE1 + j), ppBonuses, j);
            SetMonData(&gPlayerParty[i], MON_DATA_PP1 + j, arg);
        }

        // since status is u32, the four 0 assignments here are probably for safety to prevent undefined data from reaching SetMonData.
        arg[0] = 0;
        arg[1] = 0;
        arg[2] = 0;
        arg[3] = 0;
        SetMonData(&gPlayerParty[i], MON_DATA_STATUS, arg);
    }
}

u8 ScriptGiveMon(u16 species, u8 level, u16 item, u32 unused1, u32 unused2, u8 unused3)
{
    u16 nationalDexNum;
    int sentToPc;
    u8 heldItem[2];
    struct Pokemon mon;

    CreateMon(&mon, species, level, USE_RANDOM_IVS, FALSE, 0, OT_ID_PLAYER_ID, 0);
    heldItem[0] = item;
    heldItem[1] = item >> 8;
    SetMonData(&mon, MON_DATA_HELD_ITEM, heldItem);
    sentToPc = GiveMonToPlayer(&mon);
    nationalDexNum = SpeciesToNationalPokedexNum(species);

    // Don't set Pokédex flag for MON_CANT_GIVE
    switch(sentToPc)
    {
    case MON_GIVEN_TO_PARTY:
    case MON_GIVEN_TO_PC:
        GetSetPokedexFlag(nationalDexNum, FLAG_SET_SEEN);
        GetSetPokedexFlag(nationalDexNum, FLAG_SET_CAUGHT);
        break;
    }
    return sentToPc;
}

u8 ScriptGiveEgg(u16 species)
{
    struct Pokemon mon;
    u8 isEgg;

    CreateEgg(&mon, species, TRUE);
    isEgg = TRUE;
    SetMonData(&mon, MON_DATA_IS_EGG, &isEgg);

    return GiveMonToPlayer(&mon);
}

static u32 FindPartyMonOfSpecies(u16 species)
{
    u32 i;

    for (i = 0; i < PARTY_SIZE; i++)
    {
        if (GetMonData(&gPlayerParty[i], MON_DATA_SPECIES_OR_EGG) == species)
            break;
    }

    return i;
}

#define tPartyId data[0]
#define tSpecies data[1]

static void Task_EvolvePartyMon(u8 taskId)
{
    u8 partyId = gTasks[taskId].tPartyId;
    u16 species = gTasks[taskId].tSpecies;

    if (gPaletteFade.active)
        return;

    DestroyTask(taskId);
    CleanupOverworldWindowsAndTilemaps();
    gCB2_AfterEvolution = CB2_ReturnToFieldContinueScriptPlayMapMusic;
    EvolutionScene(&gPlayerParty[partyId], species, FALSE, partyId);
}

void EvolvePartyMon(void)
{
    u32 partyId = FindPartyMonOfSpecies(gSpecialVar_0x8004);
    u8 taskId;

    gSpecialVar_Result = gSpecialVar_0x8004 != SPECIES_NONE && partyId < PARTY_SIZE;
    if (!gSpecialVar_Result)
        return;

    LockPlayerFieldControls();
    FadeScreen(FADE_TO_BLACK, 0);
    taskId = CreateTask(Task_EvolvePartyMon, 10);
    gTasks[taskId].tPartyId = partyId;
    gTasks[taskId].tSpecies = gSpecialVar_0x8005;
}

#undef tPartyId
#undef tSpecies

void HasEnoughMonsForDoubleBattle(void)
{
    switch (GetMonsStateToDoubles())
    {
    case PLAYER_HAS_TWO_USABLE_MONS:
        gSpecialVar_Result = PLAYER_HAS_TWO_USABLE_MONS;
        break;
    case PLAYER_HAS_ONE_MON:
        gSpecialVar_Result = PLAYER_HAS_ONE_MON;
        break;
    case PLAYER_HAS_ONE_USABLE_MON:
        gSpecialVar_Result = PLAYER_HAS_ONE_USABLE_MON;
        break;
    }
}

static bool8 CheckPartyMonHasHeldItem(u16 item)
{
    int i;

    for(i = 0; i < PARTY_SIZE; i++)
    {
        u16 species = GetMonData(&gPlayerParty[i], MON_DATA_SPECIES_OR_EGG);
        if (species != SPECIES_NONE && species != SPECIES_EGG && GetMonData(&gPlayerParty[i], MON_DATA_HELD_ITEM) == item)
            return TRUE;
    }
    return FALSE;
}

bool8 DoesPartyHaveEnigmaBerry(void)
{
    bool8 hasItem = CheckPartyMonHasHeldItem(ITEM_ENIGMA_BERRY);
    if (hasItem == TRUE)
        GetBerryNameByBerryType(ItemIdToBerryType(ITEM_ENIGMA_BERRY), gStringVar1);

    return hasItem;
}

void CreateScriptedWildMon(u16 species, u8 level, u16 item)
{
    u8 heldItem[2];

    ZeroEnemyPartyMons();
    CreateMon(&gEnemyParty[0], species, level, USE_RANDOM_IVS, 0, 0, OT_ID_PLAYER_ID, 0);
    if (item)
    {
        heldItem[0] = item;
        heldItem[1] = item >> 8;
        SetMonData(&gEnemyParty[0], MON_DATA_HELD_ITEM, heldItem);
    }
}

void ScriptSetMonMoveSlot(u8 monIndex, u16 move, u8 slot)
{
// Allows monIndex to go out of bounds of gPlayerParty. Doesn't occur in vanilla
#ifdef BUGFIX
    if (monIndex >= PARTY_SIZE)
#else
    if (monIndex > PARTY_SIZE)
#endif
        monIndex = gPlayerPartyCount - 1;

    SetMonMoveSlot(&gPlayerParty[monIndex], move, slot);
}

// Note: When control returns to the event script, gSpecialVar_Result will be
// TRUE if the party selection was successful.
void ChooseHalfPartyForBattle(void)
{
    gMain.savedCallback = CB2_ReturnFromChooseHalfParty;
    VarSet(VAR_FRONTIER_FACILITY, FACILITY_MULTI_OR_EREADER);
    InitChooseHalfPartyForBattle(0);
}

static void CB2_ReturnFromChooseHalfParty(void)
{
    switch (gSelectedOrderFromParty[0])
    {
    case 0:
        gSpecialVar_Result = FALSE;
        break;
    default:
        gSpecialVar_Result = TRUE;
        break;
    }

    SetMainCallback2(CB2_ReturnToFieldContinueScriptPlayMapMusic);
}

void ChoosePartyForBattleFrontier(void)
{
    gMain.savedCallback = CB2_ReturnFromChooseBattleFrontierParty;
    InitChooseHalfPartyForBattle(gSpecialVar_0x8004 + 1);
}

static void CB2_ReturnFromChooseBattleFrontierParty(void)
{
    switch (gSelectedOrderFromParty[0])
    {
    case 0:
        gSpecialVar_Result = FALSE;
        break;
    default:
        gSpecialVar_Result = TRUE;
        break;
    }

    SetMainCallback2(CB2_ReturnToFieldContinueScriptPlayMapMusic);
}

void ReducePlayerPartyToSelectedMons(void)
{
    struct Pokemon party[MAX_FRONTIER_PARTY_SIZE];
    int i;

    CpuFill32(0, party, sizeof party);

    // copy the selected Pokémon according to the order.
    for (i = 0; i < MAX_FRONTIER_PARTY_SIZE; i++)
        if (gSelectedOrderFromParty[i]) // as long as the order keeps going (did the player select 1 mon? 2? 3?), do not stop
            party[i] = gPlayerParty[gSelectedOrderFromParty[i] - 1]; // index is 0 based, not literal

    CpuFill32(0, gPlayerParty, sizeof gPlayerParty);

    // overwrite the first 4 with the order copied to.
    for (i = 0; i < MAX_FRONTIER_PARTY_SIZE; i++)
        gPlayerParty[i] = party[i];

    CalculatePlayerPartyCount();
}

// The surprise opening egg is a gift, not a wild capture. Use ordinary storage
// delivery so a full party can receive him in the PC without losing a member.
void GiveBirchFromEgg(void)
{
    struct Pokemon mon;
    u16 metLevel = 0;
    u16 ball = ITEM_POKE_BALL;
    CreateMon(&mon, SPECIES_BIRCH, EGG_HATCH_LEVEL, USE_RANDOM_IVS, FALSE, 0, OT_ID_PLAYER_ID, 0);
    SetMonData(&mon, MON_DATA_MET_LEVEL, &metLevel);
    SetMonData(&mon, MON_DATA_POKEBALL, &ball);
    gSpecialVar_Result = GiveMonToPlayer(&mon);
    if (gSpecialVar_Result != MON_CANT_GIVE)
    {
        GetSetPokedexFlag(SpeciesToNationalPokedexNum(SPECIES_BIRCH), FLAG_SET_SEEN);
        GetSetPokedexFlag(SpeciesToNationalPokedexNum(SPECIES_BIRCH), FLAG_SET_CAUGHT);
    }
}
