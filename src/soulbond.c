#include "global.h"
#include "campaign_rules.h"
#include "web_room.h"
#include "pokemon.h"
#include "event_data.h"
#include "starter_choose.h"
#include "pokemon_storage_system.h"
#include "soulbond.h"
#include "battle.h"
#include "data.h"
#include "main.h"
#include "menu.h"
#include "window.h"
#include "text.h"
#include "string_util.h"
#include "region_map.h"
#include "overworld.h"
#include "event_object_lock.h"
#include "script.h"
#include "constants/region_map_sections.h"

const u8 gText_SoulbondWrongSpecies[] = _("Only the first species met here\ncan be caught in this area.");
#if CAMPAIGN_PRANK_MECHANICS
const u8 gText_SoulbondAreaCaught[] = _("You already caught one here.\nThe grass needs a lie-down.");
#else
const u8 gText_SoulbondAreaCaught[] = _("You already caught a POKéMON\nin this area.");
#endif

static const u8 sTrade[] = _("IN-GAME TRADE");
static const u8 sOther[] = _("OTHER / SPECIAL LOCATION");
static const u8 sTextHeading[] = _("SOULBOND     UP/DOWN: visits");
static const u8 sTextUnknownVisitOrder[] = _("Earlier visit; order unknown.");
static const u8 sTextFirstSpecies[] = _("First: ");
static const u8 sTextFirstUnknown[] = _("First: not recorded");
static const u8 sTextCaught[] = _("Area catch slot used.");
static const u8 sTextNotCaught[] = _("No wild catch recorded.");
static const u8 sTextSeparator[] = _(" / ");
static const u8 sTextDead[] = _("DEAD - ");
static const u8 sTextAlive[] = _("ALIVE - ");
static const u8 sTextParty[] = _("Party");
static const u8 sTextBox[] = _("Box ");
static const u8 sTextDayCare[] = _("Day Care");
static const u8 sTextCycleHint[] = _("LEFT/RIGHT: other POKéMON");
static const u8 sTextRepairHint[] = _("SELECT: repair old intro record");
static const u8 sTextRepairWarning[] = _("Only for incorrect intro records.");
static const u8 sTextRepairPrompt[] = _("Reset Route 101 catch record?");
static const u8 sTextRepairButtons[] = _("A: RESET     B: Cancel");
static const u8 sTextNoOwnedMon[] = _("No POKéMON here in your care.");
static const u8 sTextConfirmDeath[] = _("Permanently kill this POKéMON?");
static const u8 sTextConfirmButtons[] = _("A: KILL     B: Cancel");
static const u8 sTextControls[] = _("A: linked death     B: Close");

// Fills spare save bytes; no save offsets or sector sizes change.
#define LEDGER_MAGIC 0x53424E31
#define AREA_COUNT 256
#define CAUGHT 0x8000
#define SPECIES_MASK 0x1FF
#define VISIT_MAGIC 0x56495331
#define LOCAL_VISITS 48
#define MAX_VISITS (LOCAL_VISITS + sizeof(((struct SaveBlock1 *)0)->soulbondVisitOrderExtra))
struct SoulbondLedger {
    u32 magic;
    u8 packed[AREA_COUNT * 10 / 8];
    u32 visitMagic;
    u8 visitCount;
    u8 legacyVisits;
    u8 visitOrder[LOCAL_VISITS];
};
STATIC_ASSERT(MAPSEC_DYNAMIC + MAPSEC_NONE - MAPSEC_AQUA_HIDEOUT <= MAX_VISITS, soulbond_all_hoenn_visits_fit);
STATIC_ASSERT(sizeof(struct SoulbondLedger) <= sizeof(((struct SaveBlock1 *)0)->unused_3598), soulbond_ledger_fits_save);
EWRAM_DATA static u8 sWindow = 0;
EWRAM_DATA static u16 sArea = 0;
EWRAM_DATA static u16 sMon = 0;
EWRAM_DATA static u8 sVisitIndex = 0;
EWRAM_DATA static bool8 sConfirm = FALSE;
EWRAM_DATA static bool8 sDeathNotice = FALSE;
EWRAM_DATA static bool8 sRepairConfirm = FALSE;
#define OWNED_COUNT (PARTY_SIZE + TOTAL_BOXES_COUNT * IN_BOX_COUNT + DAYCARE_MON_COUNT)

static struct SoulbondLedger *Ledger(void)
{
    struct SoulbondLedger *ledger = (void *)gSaveBlock1Ptr->unused_3598;
    if (ledger->magic != LEDGER_MAGIC)
    {
        memset(ledger, 0, sizeof(*ledger));
        ledger->magic = LEDGER_MAGIC;
    }
    return ledger;
}

// Nine species bits and one catch bit per location, including special met locations.
static u16 ReadArea(u16 area)
{
    u16 bit, value = 0;
    struct SoulbondLedger *ledger = Ledger();
    for (bit = 0; bit < 10; bit++)
        if (ledger->packed[(area * 10 + bit) / 8] & (1 << ((area * 10 + bit) % 8)))
            value |= 1 << bit;
    return (value & SPECIES_MASK) | ((value & 512) ? CAUGHT : 0);
}

static void WriteArea(u16 area, u16 value)
{
    u16 bit;
    struct SoulbondLedger *ledger = Ledger();
    value = (value & SPECIES_MASK) | ((value & CAUGHT) ? 512 : 0);
    for (bit = 0; bit < 10; bit++)
    {
        u8 *byte = &ledger->packed[(area * 10 + bit) / 8];
        u8 mask = 1 << ((area * 10 + bit) % 8);
        *byte = (*byte & ~mask) | ((value & (1 << bit)) ? mask : 0);
    }
}

static bool8 IsVisitArea(u16 area)
{
    return area < MAPSEC_DYNAMIC
        || (area >= MAPSEC_AQUA_HIDEOUT && area < MAPSEC_NONE);
}

static u8 *VisitAt(u16 index)
{
    if (index < LOCAL_VISITS)
        return &Ledger()->visitOrder[index];
    return &gSaveBlock1Ptr->soulbondVisitOrderExtra[index - LOCAL_VISITS];
}

static void AppendVisit(u16 area)
{
    struct SoulbondLedger *ledger = Ledger();
    u16 i;
    if (!IsVisitArea(area))
        return;
    for (i = 0; i < ledger->visitCount; i++)
        if (*VisitAt(i) == area)
            return;
    if (ledger->visitCount < MAX_VISITS)
        *VisitAt(ledger->visitCount++) = area;
}

static struct SoulbondLedger *Visits(void)
{
    struct SoulbondLedger *ledger = Ledger();
    u16 area;
    if (ledger->visitMagic != VISIT_MAGIC || ledger->visitCount > MAX_VISITS)
    {
        ledger->visitMagic = VISIT_MAGIC;
        ledger->visitCount = 0;
        ledger->legacyVisits = 0;
        memset(ledger->visitOrder, 0, sizeof(ledger->visitOrder));
        memset(gSaveBlock1Ptr->soulbondVisitOrderExtra, 0, sizeof(gSaveBlock1Ptr->soulbondVisitOrderExtra));
        // Older saves contain no chronology. Recover only evidence of a visit,
        // never a received/traded Pokemon's potentially unvisited met location.
        for (area = 0; area < AREA_COUNT; area++)
            if (ReadArea(area) || (area <= MAPSEC_EVER_GRANDE_CITY
                && FlagGet(FLAG_VISITED_LITTLEROOT_TOWN + area)))
                AppendVisit(area);
        ledger->legacyVisits = ledger->visitCount;
    }
    return ledger;
}

void SoulbondRecordVisit(void)
{
    u16 area = GetCurrentRegionMapSectionId();
    Visits();
    if (area == MAPSEC_DYNAMIC)
        area = GetSavedWarpRegionMapSectionId();
    AppendVisit(area);
}

static struct BoxPokemon *Owned(u16 n)
{
    if (n < PARTY_SIZE)
        return &gPlayerParty[n].box;
    n -= PARTY_SIZE;
    if (n < TOTAL_BOXES_COUNT * IN_BOX_COUNT)
        return GetBoxedMonPtr(n / IN_BOX_COUNT, n % IN_BOX_COUNT);
    return &gSaveBlock1Ptr->daycare.mons[n - TOTAL_BOXES_COUNT * IN_BOX_COUNT].mon;
}

// Area is the bond key, matching the tracker. Apply to all owned members of
// that bond; eggs and unknown/special receipt locations are not route bonds.
u16 SoulbondApplyLinkedDeaths(const u8 *areas, u16 *lastArea)
{
    u16 n, count = 0, area;
    for (n = 0; n < OWNED_COUNT; n++)
    {
        struct BoxPokemon *mon = Owned(n);
        if (!mon->hasSpecies || mon->isEgg || mon->isDead)
            continue;
        area = GetBoxMonData(mon, MON_DATA_MET_LOCATION);
        if (area >= MAPSEC_NONE || !(areas[area / 8] & (1 << (area % 8))))
            continue;
        // Mark first so SetMonData cannot broadcast this received death again.
        mon->isDead = TRUE;
        if (n < PARTY_SIZE)
        {
            u16 hp = 0;
            SetMonData(&gPlayerParty[n], MON_DATA_HP, &hp);
        }
        *lastArea = area;
        count++;
    }
    return count;
}

static bool8 Matches(u16 n)
{
    struct BoxPokemon *mon = Owned(n);
    return GetBoxMonData(mon, MON_DATA_SPECIES) != SPECIES_NONE
        && GetBoxMonData(mon, MON_DATA_MET_LOCATION) == sArea;
}

static void FindMon(void)
{
    for (sMon = 0; sMon < OWNED_COUNT; sMon++)
        if (Matches(sMon))
            break;
}

// Older builds created the gifted starter while physically on Route 101.
// Its receipt belongs to Birch's lab, not to the route's wild encounters.
static void RepairStarterLocation(void)
{
    u16 n, choice = VarGet(VAR_STARTER_MON);
    u16 species;
    u8 location = MAPSEC_LITTLEROOT_TOWN;
    u32 trainerId = gSaveBlock2Ptr->playerTrainerId[0]
        | (gSaveBlock2Ptr->playerTrainerId[1] << 8)
        | (gSaveBlock2Ptr->playerTrainerId[2] << 16)
        | (gSaveBlock2Ptr->playerTrainerId[3] << 24);
    if (choice > 2)
        return;
    species = GetStarterPokemon(choice);
    for (n = 0; n < OWNED_COUNT; n++)
    {
        struct BoxPokemon *mon = Owned(n);
        if (GetBoxMonData(mon, MON_DATA_SPECIES) == species
            && GetBoxMonData(mon, MON_DATA_MET_LOCATION) == MAPSEC_ROUTE_101
            && GetBoxMonData(mon, MON_DATA_MET_LEVEL) == 5
            && GetBoxMonData(mon, MON_DATA_OT_ID) == trainerId)
            SetBoxMonData(mon, MON_DATA_MET_LOCATION, &location);
    }
}

bool8 SoulbondIsTrackedWildBattle(void)
{
    if (GetCurrentRegionMapSectionId() == MAPSEC_ROUTE_101
        && VarGet(VAR_ROUTE101_STATE) < 3)
        return FALSE;
    return !(gBattleTypeFlags & (BATTLE_TYPE_TRAINER | BATTLE_TYPE_LINK | BATTLE_TYPE_RECORDED
        | BATTLE_TYPE_FRONTIER | BATTLE_TYPE_FIRST_BATTLE | BATTLE_TYPE_WALLY_TUTORIAL));
}

void SoulbondRecordEncounter(void)
{
    u16 area = GetCurrentRegionMapSectionId();
    if (!SoulbondIsTrackedWildBattle() || area >= AREA_COUNT)
        return;
    if (ReadArea(area) == 0)
        WriteArea(area, GetMonData(&gEnemyParty[0], MON_DATA_SPECIES));
}

u8 SoulbondCheckCatch(struct Pokemon *mon)
{
    u16 area = GetCurrentRegionMapSectionId();
    u16 entry;
    if (!SoulbondIsTrackedWildBattle() || area >= AREA_COUNT)
        return SOULBOND_CATCH_ALLOWED;
    // Normally recorded at battle intro. Also cover saves resumed mid-battle.
    SoulbondRecordEncounter();
    entry = ReadArea(area);
    if (entry & CAUGHT)
        return SOULBOND_AREA_CAUGHT;
    if ((entry & SPECIES_MASK) != GetMonData(mon, MON_DATA_SPECIES))
        return SOULBOND_WRONG_SPECIES;
    return SOULBOND_CATCH_ALLOWED;
}

void SoulbondRecordCatch(struct Pokemon *mon)
{
    u16 area = GetCurrentRegionMapSectionId();
    if (!SoulbondIsTrackedWildBattle() || area >= AREA_COUNT)
        return;
    if (ReadArea(area) == 0)
        WriteArea(area, GetMonData(mon, MON_DATA_SPECIES));
    WriteArea(area, ReadArea(area) | CAUGHT);
}

void SoulbondFormatDeathNotice(u8 *dest, struct BoxPokemon *mon, bool8 paged)
{
    static const u8 sYour[] = _("Your ");
    static const u8 sUnknown[] = _("unknown-area");
    static const u8 sDied[] = _("\nPOKéMON died.");
    static const u8 sTellPage[] = _("\pTell the others.\p");
    static const u8 sTellLine[] = _("\nTell the others.");
    u8 areaName[40];
    u16 area = GetBoxMonData(mon, MON_DATA_MET_LOCATION);
    if (area < MAPSEC_NONE)
        GetMapName(areaName, area, 0);
    else
        StringCopy(areaName, sUnknown);
    StringCopy(dest, sYour);
    StringAppend(dest, areaName);
    StringAppend(dest, sDied);
    StringAppend(dest, paged ? sTellPage : sTellLine);
}

static void Print(const u8 *text, u8 y)
{
    AddTextPrinterParameterized(sWindow, FONT_NORMAL, text, 2, y, TEXT_SKIP_DRAW, NULL);
}

static void Draw(void)
{
    u8 text[80];
    u16 entry = ReadArea(sArea);
    FillWindowPixelBuffer(sWindow, PIXEL_FILL(1));
    if (sDeathNotice)
    {
        SoulbondFormatDeathNotice(text, Owned(sMon), FALSE);
        Print(text, 34);
        CopyWindowToVram(sWindow, COPYWIN_FULL);
        return;
    }
    Print(sTextHeading, 0);
    if (sArea >= MAPSEC_NONE)
        StringCopy(text, sArea == METLOC_IN_GAME_TRADE ? sTrade : sOther);
    else
        GetMapName(text, sArea, 0);
    Print(text, 18);
    if (entry & SPECIES_MASK)
    {
        StringCopy(text, sTextFirstSpecies);
        StringAppend(text, gSpeciesNames[entry & SPECIES_MASK]);
    }
    else
        StringCopy(text, sTextFirstUnknown);
    Print(text, 34);
    Print(entry & CAUGHT ? sTextCaught : sTextNotCaught, 50);
    if (sMon < OWNED_COUNT)
    {
        struct BoxPokemon *mon = Owned(sMon);
        GetBoxMonData(mon, MON_DATA_NICKNAME, text);
        text[POKEMON_NAME_LENGTH] = EOS;
        StringAppend(text, sTextSeparator);
        StringAppend(text, gSpeciesNames[GetBoxMonData(mon, MON_DATA_SPECIES)]);
        Print(text, 68);
        StringCopy(text, mon->isDead ? sTextDead : sTextAlive);
        if (sMon < PARTY_SIZE)
            StringAppend(text, sTextParty);
        else if (sMon < PARTY_SIZE + TOTAL_BOXES_COUNT * IN_BOX_COUNT)
        {
            u8 number[8];
            StringAppend(text, sTextBox);
            ConvertIntToDecimalStringN(number, (sMon - PARTY_SIZE) / IN_BOX_COUNT + 1, STR_CONV_MODE_LEFT_ALIGN, 2);
            StringAppend(text, number);
        }
        else
            StringAppend(text, sTextDayCare);
        Print(text, 84);
        Print(sTextCycleHint, 100);
    }
    else
        Print(sTextNoOwnedMon, 76);
    if (sRepairConfirm)
    {
        Print(sTextRepairWarning, 100);
        Print(sTextRepairPrompt, 116);
        Print(sTextRepairButtons, 132);
    }
    else if (sConfirm)
    {
        Print(sTextConfirmDeath, 116);
        Print(sTextConfirmButtons, 132);
    }
    else
    {
        if (sArea == MAPSEC_ROUTE_101 && entry != 0)
            Print(sTextRepairHint, 116);
        else if (sVisitIndex < Visits()->legacyVisits)
            Print(sTextUnknownVisitOrder, 116);
        Print(sTextControls, 132);
    }
    CopyWindowToVram(sWindow, COPYWIN_FULL);
}

void SoulbondOpen(void)
{
    RepairStarterLocation();
    sDeathNotice = FALSE;
    sRepairConfirm = FALSE;
    SoulbondRecordVisit();
    sVisitIndex = 0;
    sArea = Visits()->visitCount ? *VisitAt(0) : GetCurrentRegionMapSectionId();
    sConfirm = FALSE;
    FindMon();
    {
        const struct WindowTemplate template = {0, 1, 1, 28, 18, 15, 8};
        sWindow = AddWindow(&template);
    }
    DrawStdWindowFrame(sWindow, FALSE);
    PutWindowTilemap(sWindow);
    Draw();
}

bool8 SoulbondMenuInput(void)
{
    u16 n;
    if (sDeathNotice)
    {
        if (!JOY_NEW(A_BUTTON | B_BUTTON))
            return FALSE;
        sDeathNotice = FALSE;
        if (IsPlayerPartyDead())
        {
            DoSoftReset();
            return FALSE;
        }
    }
    else if (sRepairConfirm)
    {
        if (JOY_NEW(B_BUTTON))
            sRepairConfirm = FALSE;
        else if (JOY_NEW(A_BUTTON))
        {
            WriteArea(MAPSEC_ROUTE_101, 0);
            sRepairConfirm = FALSE;
        }
        else
            return FALSE;
    }
    else if (sConfirm)
    {
        if (JOY_NEW(B_BUTTON))
            sConfirm = FALSE;
        else if (JOY_NEW(A_BUTTON))
        {
            if (sMon < PARTY_SIZE)
            {
                u16 hp = 0;
                SetMonData(&gPlayerParty[sMon], MON_DATA_HP, &hp);
            }
            else
            {
                WebRoomRecordDeath(Owned(sMon));
                Owned(sMon)->isDead = TRUE;
            }
            sDeathNotice = TRUE;
            sConfirm = FALSE;
        }
        else
            return FALSE;
    }
    else if (JOY_NEW(B_BUTTON | START_BUTTON))
    {
        ClearStdWindowAndFrameToTransparent(sWindow, TRUE);
        RemoveWindow(sWindow);
        ScriptUnfreezeObjectEvents();
        UnlockPlayerFieldControls();
        return TRUE;
    }
    else if (JOY_NEW(DPAD_UP | DPAD_DOWN))
    {
        u8 count = Visits()->visitCount;
        if (count == 0)
            return FALSE;
        sVisitIndex = (sVisitIndex + (JOY_NEW(DPAD_DOWN) ? 1 : count - 1)) % count;
        sArea = *VisitAt(sVisitIndex);
        FindMon();
    }
    else if (JOY_NEW(DPAD_LEFT | DPAD_RIGHT))
    {
        for (n = 0; n < OWNED_COUNT; n++)
        {
            sMon = (sMon + (JOY_NEW(DPAD_RIGHT) ? 1 : OWNED_COUNT - 1)) % OWNED_COUNT;
            if (Matches(sMon))
                break;
        }
        if (n == OWNED_COUNT)
            sMon = OWNED_COUNT;
    }
    else if (JOY_NEW(SELECT_BUTTON) && sArea == MAPSEC_ROUTE_101 && ReadArea(sArea) != 0)
        sRepairConfirm = TRUE;
    else if (JOY_NEW(A_BUTTON) && sMon < OWNED_COUNT && !Owned(sMon)->isDead)
        sConfirm = TRUE;
    else
        return FALSE;
    Draw();
    return FALSE;
}
