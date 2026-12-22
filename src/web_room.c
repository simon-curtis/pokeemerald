#include "global.h"
#include "story.h"
#include "event_data.h"
#include "web_room.h"
#include "main.h"
#include "fieldmap.h"
#include "overworld.h"
#include "event_object_movement.h"
#include "field_player_avatar.h"
#include "pokemon.h"
#include "sprite.h"
#include "palette.h"
#include "soulbond.h"
#include "script.h"
#include "task.h"

STATIC_ASSERT(sizeof(struct WebRoomPosition) == 16, web_position_wire_size);
STATIC_ASSERT(sizeof(struct WebRoomMailbox) == 312, web_mailbox_wire_size);
EWRAM_DATA volatile struct WebRoomMailbox gWebRoom = {0};
static EWRAM_DATA u8 sSprites[WEB_ROOM_PEERS] = {SPRITE_NONE, SPRITE_NONE, SPRITE_NONE};
static EWRAM_DATA struct WebRoomPosition sPeers[WEB_ROOM_PEERS] = {0};
static EWRAM_DATA u32 sHeartbeat = 0;
static EWRAM_DATA u32 sHeartbeatFrame = 0;
static void WebRoomSprite(struct Sprite *sprite);
static void ApplySoulbond(void);
static void Task_SoulbondWipe(u8 taskId);
static EWRAM_DATA u8 sLinkedAreas[32] = {0};
static EWRAM_DATA u32 sLinkedRun = 0;
static EWRAM_DATA u32 sLinkedCheckFrame = 0;


static void RemovePeer(u8 i)
{
    if (sSprites[i] < MAX_SPRITES && gSprites[sSprites[i]].inUse
        && gSprites[sSprites[i]].callback == WebRoomSprite)
        DestroySprite(&gSprites[sSprites[i]]);
    sSprites[i] = SPRITE_NONE;
}

void WebRoomTick(void)
{
    u8 i;
    struct ObjectEvent *player;
    struct Sprite *sprite;
    s16 tileX, tileY;
    bool8 active;
    if (gWebRoom.version != 3)
    {
        gWebRoom.version = 3;
        gWebRoom.size = sizeof(gWebRoom);
        // ASCII EMRMWEB1. The browser also verifies a live frame counter.
        gWebRoom.magic[0] = 0x4D524D45;
        gWebRoom.magic[1] = 0x31424557;
        for (i = 0; i < WEB_ROOM_PEERS; i++)
            sSprites[i] = SPRITE_NONE;
    }
    gWebRoom.frame++;
    gWebRoom.outSequence++;
    active = gMain.callback2 == CB2_Overworld && !gMain.inBattle && !gPaletteFade.active
        && gPlayerAvatar.objectEventId < OBJECT_EVENTS_COUNT;
    player = &gObjectEvents[gPlayerAvatar.objectEventId < OBJECT_EVENTS_COUNT ? gPlayerAvatar.objectEventId : 0];
    active = active && player->active && player->spriteId < MAX_SPRITES;
    gWebRoom.local.active = active;
    if (active)
    {
        sprite = &gSprites[player->spriteId];
        SetSpritePosToMapCoords(player->currentCoords.x, player->currentCoords.y, &tileX, &tileY);
        gWebRoom.runId = gSaveBlock2Ptr->playerTrainerId[0]
            | (gSaveBlock2Ptr->playerTrainerId[1] << 8)
            | (gSaveBlock2Ptr->playerTrainerId[2] << 16)
            | ((u32)gSaveBlock2Ptr->playerTrainerId[3] << 24);
        gWebRoom.campaignId = gStoryDefinition.id;
        gWebRoom.checkpointReached = gStoryDefinition.checkpointVar ? VarGet(gStoryDefinition.checkpointVar) : 0;
        gWebRoom.local.group = gSaveBlock1Ptr->location.mapGroup;
        gWebRoom.local.map = gSaveBlock1Ptr->location.mapNum;
        gWebRoom.local.x = (player->currentCoords.x - MAP_OFFSET) * 16 + sprite->x - (tileX + 8);
        gWebRoom.local.y = (player->currentCoords.y - MAP_OFFSET) * 16 + sprite->y - (tileY + 16 + sprite->centerToCornerVecY);
        gWebRoom.local.gender = gSaveBlock2Ptr->playerGender;
        gWebRoom.local.direction = player->facingDirection;
        gWebRoom.local.elevation = player->currentElevation;
        gWebRoom.local.moving = player->currentCoords.x != player->previousCoords.x || player->currentCoords.y != player->previousCoords.y;
    }
    gWebRoom.outSequence++;
    ApplySoulbond();
    if (!active || !gWebRoom.enabled)
        for (i = 0; i < WEB_ROOM_PEERS; i++)
            RemovePeer(i);
}

static void Task_SoulbondWipe(u8 taskId)
{
    // Leave time for the browser to read the receipt and show the linked-death
    // notice before the reset clears EWRAM. Pausing the emulator pauses this too.
    if (++gTasks[taskId].data[0] >= 90)
        DoSoftReset();
}

static void ApplySoulbond(void)
{
    u32 sequence = gWebRoom.soulSequence;
    u16 i, count, lastArea = 0;
    u8 areas[32];
    if (!gWebRoom.local.active || ArePlayerFieldControlsLocked()
        || ScriptContext_IsEnabled() || FuncIsActiveTask(Task_SoulbondWipe))
        return;
    if (sLinkedRun != gWebRoom.runId)
    {
        for (i = 0; i < sizeof(sLinkedAreas); i++)
            sLinkedAreas[i] = 0;
        sLinkedRun = gWebRoom.runId;
        gWebRoom.soulAck = 0;
    }
    if (!sequence || (sequence & 1) || gWebRoom.soulRunId != gWebRoom.runId)
        return;
    if (sequence != gWebRoom.soulAck)
    {
        for (i = 0; i < sizeof(areas); i++)
            areas[i] = gWebRoom.soulAreas[i];
        if (sequence != gWebRoom.soulSequence)
            return;
        for (i = 0; i < sizeof(areas); i++)
            sLinkedAreas[i] = areas[i];
        gWebRoom.soulAck = sequence;
    }
    else if (gWebRoom.frame - sLinkedCheckFrame < 60)
        return;
    sLinkedCheckFrame = gWebRoom.frame;
    count = SoulbondApplyLinkedDeaths(sLinkedAreas, &lastArea);
    if (!count)
        return;
    gWebRoom.soulLastArea = lastArea;
    gWebRoom.soulKilled += count;
    if (gPlayerPartyCount && IsPlayerPartyDead())
    {
        LockPlayerFieldControls();
        CreateTask(Task_SoulbondWipe, 0);
    }
}

void WebRoomRecordDeath(struct BoxPokemon *mon)
{
    u32 sequence;
    volatile struct WebRoomDeath *event;
    if (mon->isDead || mon->isEgg || !mon->hasSpecies)
        return;
    sequence = gWebRoom.deathCount + 1;
    event = &gWebRoom.deaths[(sequence - 1) % WEB_ROOM_DEATHS];
    event->sequence = 0;
    event->personality = GetBoxMonData(mon, MON_DATA_PERSONALITY);
    event->species = GetBoxMonData(mon, MON_DATA_SPECIES);
    event->area = GetBoxMonData(mon, MON_DATA_MET_LOCATION);
    event->sequence = sequence;
    gWebRoom.deathCount = sequence;
}

void WebRoomDraw(void)
{
    u8 i;
    u32 seq = gWebRoom.inSequence;
    struct WebRoomPosition peers[WEB_ROOM_PEERS];
    if (!gWebRoom.local.active || !gWebRoom.enabled)
        return;
    if (!(seq & 1))
    {
        for (i = 0; i < WEB_ROOM_PEERS; i++)
            peers[i] = gWebRoom.peers[i];
        if (seq == gWebRoom.inSequence)
        {
            for (i = 0; i < WEB_ROOM_PEERS; i++)
                sPeers[i] = peers[i];
            if (sHeartbeat != gWebRoom.heartbeat)
            {
                sHeartbeat = gWebRoom.heartbeat;
                sHeartbeatFrame = gWebRoom.frame;
                gWebRoom.acknowledgedHeartbeat = sHeartbeat;
            }
        }
    }
    for (i = 0; i < WEB_ROOM_PEERS; i++)
    {
        struct WebRoomPosition *peer = &sPeers[i];
        if (gWebRoom.frame - sHeartbeatFrame > 180 || !peer->active
            || peer->group != gWebRoom.local.group || peer->map != gWebRoom.local.map
            || peer->gender > 1 || peer->direction < 1 || peer->direction > 4
            || peer->x < -32 || peer->y < -32 || peer->x > 8192 || peer->y > 8192)
        {
            RemovePeer(i);
            continue;
        }
        if (sSprites[i] < MAX_SPRITES && gSprites[sSprites[i]].callback == WebRoomSprite
            && gSprites[sSprites[i]].data[3] != peer->gender)
            RemovePeer(i);
        if (sSprites[i] >= MAX_SPRITES || !gSprites[sSprites[i]].inUse || gSprites[sSprites[i]].callback != WebRoomSprite)
        {
            sSprites[i] = CreateObjectGraphicsSprite(GetRivalAvatarGraphicsIdByStateIdAndGender(PLAYER_AVATAR_STATE_NORMAL, peer->gender), WebRoomSprite, 0, 0, 0);
            if (sSprites[i] >= MAX_SPRITES)
                continue;
            gSprites[sSprites[i]].data[0] = i;
            gSprites[sSprites[i]].data[1] = peer->x;
            gSprites[sSprites[i]].data[2] = peer->y;
            gSprites[sSprites[i]].data[3] = peer->gender;
            gSprites[sSprites[i]].coordOffsetEnabled = TRUE;
        }
        WebRoomSprite(&gSprites[sSprites[i]]);
    }
}

static s16 Approach(s16 current, s16 target)
{
    s16 delta = target - current;
    if (delta > 64 || delta < -64) return target;
    if (delta > 3) return current + 3;
    if (delta < -3) return current - 3;
    return target;
}

static void WebRoomSprite(struct Sprite *sprite)
{
    struct WebRoomPosition *peer = &sPeers[sprite->data[0]];
    s16 x, y;
    bool8 moving = sprite->data[1] != peer->x || sprite->data[2] != peer->y;
    sprite->data[1] = Approach(sprite->data[1], peer->x);
    sprite->data[2] = Approach(sprite->data[2], peer->y);
    x = sprite->data[1];
    y = sprite->data[2];
    SetSpritePosToMapCoords((x >> 4) + MAP_OFFSET, (y >> 4) + MAP_OFFSET, &sprite->x, &sprite->y);
    sprite->x += (x & 15) + 8;
    sprite->y += (y & 15) + 16 + sprite->centerToCornerVecY;
    StartSpriteAnimIfDifferent(sprite, GetFaceDirectionAnimNum(peer->direction) + (moving ? 4 : 0));
    SetObjectSubpriorityByElevation(peer->elevation, sprite, 1);
    sprite->oam.priority = ElevationToPriority(peer->elevation);
    UpdateObjectEventSpriteInvisibility(sprite, FALSE);
}
