#include "global.h"
#include "event_data.h"
#include "event_object_movement.h"
#include "field_camera.h"
#include "fieldmap.h"
#include "map_changes.h"
#include "overworld.h"
#include "pokemon_storage_system.h"
#include "save.h"
#include "script.h"
#include "constants/event_object_movement.h"

enum
{
    CHANGE_NONE,
    CHANGE_TILE,
    CHANGE_CHARACTER,
};

STATIC_ASSERT(sizeof(struct PokemonStorage) <= SECTOR_DATA_SIZE * NUM_PKMN_STORAGE_SECTORS, MapChangesFitInTheSave);

void ClearMapChanges(void)
{
    CpuFill16(0, gPokemonStoragePtr->mapChanges, sizeof(gPokemonStoragePtr->mapChanges));
}

static bool32 IsOnMap(const struct MapChange *change, u8 mapGroup, u8 mapNum)
{
    return change->mapGroup == mapGroup && change->mapNum == mapNum;
}

static bool32 IsSameChange(const struct MapChange *one, const struct MapChange *other)
{
    if (one->kind != other->kind || !IsOnMap(one, other->mapGroup, other->mapNum))
        return FALSE;
    if (one->kind == CHANGE_TILE)
        return one->x == other->x && one->y == other->y;
    return one->subject == other->subject;
}

static void RememberChange(struct MapChange *change)
{
    s32 i;
    struct MapChange *known = gPokemonStoragePtr->mapChanges;

    change->mapGroup = gSaveBlock1Ptr->location.mapGroup;
    change->mapNum = gSaveBlock1Ptr->location.mapNum;
    for (i = 0; i < MAP_CHANGES_COUNT && known[i].kind != CHANGE_NONE; i++)
    {
        if (!IsSameChange(&known[i], change))
            continue;
        if (change->facing == DIR_NONE)
            change->facing = known[i].facing;
        break;
    }
    if (i < MAP_CHANGES_COUNT)
        known[i] = *change;
}

static void ApplyTilesOf(u8 mapGroup, u8 mapNum, s32 left, s32 top)
{
    s32 i;
    const struct MapChange *change = gPokemonStoragePtr->mapChanges;

    for (i = 0; i < MAP_CHANGES_COUNT && change->kind != CHANGE_NONE; i++, change++)
    {
        if (change->kind == CHANGE_TILE && IsOnMap(change, mapGroup, mapNum))
            MapGridSetMetatileIdAt(left + change->x + MAP_OFFSET, top + change->y + MAP_OFFSET, change->subject);
    }
}

static void ApplyTilesOfNeighbor(const struct MapConnection *connection)
{
    const struct MapLayout *layout = GetMapHeaderFromConnection(connection)->mapLayout;
    s32 left = connection->offset;
    s32 top = connection->offset;

    switch (connection->direction)
    {
    case CONNECTION_SOUTH:
        top = gMapHeader.mapLayout->height;
        break;
    case CONNECTION_NORTH:
        top = -layout->height;
        break;
    case CONNECTION_WEST:
        left = -layout->width;
        break;
    case CONNECTION_EAST:
        left = gMapHeader.mapLayout->width;
        break;
    default:
        return;
    }
    ApplyTilesOf(connection->mapGroup, connection->mapNum, left, top);
}

void ApplyTileChanges(void)
{
    s32 i;

    ApplyTilesOf(gSaveBlock1Ptr->location.mapGroup, gSaveBlock1Ptr->location.mapNum, 0, 0);
    if (gMapHeader.connections == NULL)
        return;
    for (i = 0; i < gMapHeader.connections->count; i++)
        ApplyTilesOfNeighbor(&gMapHeader.connections->connections[i]);
}

static struct ObjectEventTemplate *FindTemplate(u8 localId)
{
    s32 i;

    for (i = 0; i < gMapHeader.events->objectEventCount; i++)
    {
        if (gSaveBlock1Ptr->objectEventTemplates[i].localId == localId)
            return &gSaveBlock1Ptr->objectEventTemplates[i];
    }
    return NULL;
}

static void SettleTemplate(struct ObjectEventTemplate *template, const struct MapChange *change)
{
    template->x = change->x;
    template->y = change->y;
    if (change->facing != DIR_NONE)
        template->movementType = GetTrainerFacingDirectionMovementType(change->facing);
}

void ApplyCharacterChanges(void)
{
    s32 i;
    struct ObjectEventTemplate *template;
    const struct MapChange *change = gPokemonStoragePtr->mapChanges;

    for (i = 0; i < MAP_CHANGES_COUNT && change->kind != CHANGE_NONE; i++, change++)
    {
        if (change->kind != CHANGE_CHARACTER || !IsOnMap(change, gSaveBlock1Ptr->location.mapGroup, gSaveBlock1Ptr->location.mapNum))
            continue;
        template = FindTemplate(change->subject);
        if (template != NULL)
            SettleTemplate(template, change);
    }
}

void ChangeTiles(struct ScriptContext *ctx)
{
    u16 x;

    while ((x = ScriptReadHalfword(ctx)) != TILE_CHANGES_END)
    {
        struct MapChange change = {0};

        change.kind = CHANGE_TILE;
        change.x = x;
        change.y = ScriptReadHalfword(ctx);
        change.subject = ScriptReadHalfword(ctx);
        MapGridSetMetatileIdAt(change.x + MAP_OFFSET, change.y + MAP_OFFSET, change.subject);
        RememberChange(&change);
    }
    DrawWholeMapView();
}

static void SettleOnScreen(struct ObjectEvent *objectEvent, const struct MapChange *change)
{
    s16 x = change->x + MAP_OFFSET;
    s16 y = change->y + MAP_OFFSET;

    if (objectEvent->currentCoords.x != x || objectEvent->currentCoords.y != y)
        MoveObjectEventToMapCoords(objectEvent, x, y);
    objectEvent->initialCoords = objectEvent->currentCoords;
    if (change->facing == DIR_NONE)
        return;
    ObjectEventTurn(objectEvent, change->facing);
    SetTrainerMovementType(objectEvent, GetTrainerFacingDirectionMovementType(change->facing));
}

void SettleObject(struct ScriptContext *ctx)
{
    struct MapChange change = {0};
    struct ObjectEventTemplate *template;
    struct ObjectEvent *objectEvent = NULL;
    u8 objectEventId;
    u8 localId = VarGet(ScriptReadHalfword(ctx));
    u8 facing = ScriptReadByte(ctx);
    u16 x = ScriptReadHalfword(ctx);
    u16 y = ScriptReadHalfword(ctx);

    template = FindTemplate(localId);
    if (template == NULL)
        return;
    if (!TryGetObjectEventIdByLocalIdAndMap(localId, gSaveBlock1Ptr->location.mapNum, gSaveBlock1Ptr->location.mapGroup, &objectEventId))
        objectEvent = &gObjectEvents[objectEventId];
    if (x == WHERE_THEY_STAND)
    {
        x = objectEvent ? objectEvent->currentCoords.x - MAP_OFFSET : template->x;
        y = objectEvent ? objectEvent->currentCoords.y - MAP_OFFSET : template->y;
    }
    change.kind = CHANGE_CHARACTER;
    change.subject = localId;
    change.facing = facing;
    change.x = x;
    change.y = y;
    RememberChange(&change);
    SettleTemplate(template, &change);
    if (objectEvent)
        SettleOnScreen(objectEvent, &change);
    else
        TrySpawnObjectEvents(0, 0);
}
