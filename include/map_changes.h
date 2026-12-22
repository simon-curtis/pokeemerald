#ifndef GUARD_MAP_CHANGES_H
#define GUARD_MAP_CHANGES_H

#include "constants/map_changes.h"

struct MapChange
{
    u8 mapGroup;
    u8 mapNum;
    u8 x;
    u8 y;
    u8 kind;
    u8 facing;
    u16 subject;
};

struct ScriptContext;

void ClearMapChanges(void);
void ApplyTileChanges(void);
void ApplyCharacterChanges(void);
void ChangeTiles(struct ScriptContext *ctx);
void SettleObject(struct ScriptContext *ctx);

#endif // GUARD_MAP_CHANGES_H
