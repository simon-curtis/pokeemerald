#ifndef GUARD_NEW_GAME_CONFIG_H
#define GUARD_NEW_GAME_CONFIG_H

// Managed by the map builder. Changes apply after rebuilding and starting a new game.
// map-builder-new-game: {"mode":"custom","mapName":"FirstTown","x":10,"y":10,"facing":"south","respawn":"HEAL_LOCATION_FIRST_TOWN","flags":[],"variables":[]}
#define NEW_GAME_CUSTOM_START TRUE
#define NEW_GAME_START_MAP MAP_FIRST_TOWN
#define NEW_GAME_START_X 10
#define NEW_GAME_START_Y 10
#define NEW_GAME_START_FACING DIR_SOUTH
#define NEW_GAME_APPLY_STATE() do { SetLastHealLocationWarp(HEAL_LOCATION_FIRST_TOWN); } while (0)

#endif
