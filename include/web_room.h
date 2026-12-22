#ifndef GUARD_WEB_ROOM_H
#define GUARD_WEB_ROOM_H
struct BoxPokemon;
#define WEB_ROOM_PEERS 3
#define WEB_ROOM_DEATHS 8
struct WebRoomPosition {
    u16 group, map;
    s16 x, y; // Map-relative pixel coordinates, not screen coordinates.
    u8 gender, direction, elevation, active, moving;
    u8 reserved[3];
};
struct WebRoomDeath {
    u32 sequence, personality;
    u16 species, area;
    u32 reserved;
};
struct WebRoomMailbox {
    u32 magic[2], version, size, frame, outSequence;
    struct WebRoomPosition local;
    u32 deathCount;
    struct WebRoomDeath deaths[WEB_ROOM_DEATHS];
    u32 inSequence, heartbeat, enabled;
    struct WebRoomPosition peers[WEB_ROOM_PEERS];
    u32 acknowledgedHeartbeat;
    u32 soulSequence, soulRunId;
    u8 soulAreas[32];
    u32 soulAck, soulKilled, runId, soulLastArea;
    u32 campaignId, checkpointReached;
    u32 checkpointRoom, checkpointReleased, checkpointRun;
};
extern volatile struct WebRoomMailbox gWebRoom;
void WebRoomTick(void);
void WebRoomDraw(void);
void WebRoomRecordDeath(struct BoxPokemon *mon);
#endif
