#include "global.h"
#include "script_movement.h"
#include "event_object_movement.h"
#include "fieldmap.h"
#include "malloc.h"
#include "task.h"
#include "util.h"
#include "constants/event_objects.h"
#include "constants/event_object_movement.h"

#define ROUTE_WINDOW 41
#define ROUTE_MAX_STEPS 64
#define ROUTE_START 0xFF
#define ROUTE_BLOCKING_COLLISION (~(1 << (COLLISION_OUTSIDE_RANGE - 1)))

struct WalkToRoute
{
    const u8 *resumeScript;
    u8 steps[ROUTE_MAX_STEPS + 1];
};

static void ScriptMovement_StartMoveObjects(u8 priority);
static u8 GetMoveObjectsTaskId(void);
static bool8 ScriptMovement_TryAddNewMovement(u8 taskId, u8 objEventId, const u8 *movementScript);
static u8 GetMovementScriptIdFromObjectEventId(u8 taskId, u8 objEventId);
static bool8 IsMovementScriptFinished(u8 taskId, u8 moveScrId);
static void ScriptMovement_AddNewMovement(u8 taskId, u8 moveScrId, u8 objEventId, const u8 *movementScript);
static void ScriptMovement_UnfreezeActiveObjects(u8 taskId);
static void ScriptMovement_MoveObjects(u8 taskId);
static void ScriptMovement_TakeStep(u8 taskId, u8 moveScrId, u8 objEventId, const u8 *movementScript);

static EWRAM_DATA const u8 *sMovementScripts[OBJECT_EVENTS_COUNT] = {0};
static EWRAM_DATA struct WalkToRoute sWalkToRoutes[4] = {0};

static const u8 sMovementEnd[] = { MOVEMENT_ACTION_STEP_END };
static const u8 sRouteDirs[] = { DIR_EAST, DIR_WEST, DIR_SOUTH, DIR_NORTH };
static const s8 sRouteDx[] = { [DIR_SOUTH] = 0, [DIR_NORTH] = 0, [DIR_WEST] = -1, [DIR_EAST] = 1 };
static const s8 sRouteDy[] = { [DIR_SOUTH] = 1, [DIR_NORTH] = -1, [DIR_WEST] = 0, [DIR_EAST] = 0 };

bool8 ScriptMovement_StartObjectMovementScript(u8 localId, u8 mapNum, u8 mapGroup, const u8 *movementScript)
{
    u8 objEventId;

    if (TryGetObjectEventIdByLocalIdAndMap(localId, mapNum, mapGroup, &objEventId))
        return TRUE;
    if (!FuncIsActiveTask(ScriptMovement_MoveObjects))
        ScriptMovement_StartMoveObjects(50);
    return ScriptMovement_TryAddNewMovement(GetMoveObjectsTaskId(), objEventId, movementScript);
}

bool8 ScriptMovement_IsObjectMovementFinished(u8 localId, u8 mapNum, u8 mapGroup)
{
    u8 objEventId;
    u8 taskId;
    u8 moveScrId;

    if (TryGetObjectEventIdByLocalIdAndMap(localId, mapNum, mapGroup, &objEventId))
        return TRUE;
    taskId = GetMoveObjectsTaskId();
    moveScrId = GetMovementScriptIdFromObjectEventId(taskId, objEventId);
    if (moveScrId == OBJECT_EVENTS_COUNT)
        return TRUE;
    return IsMovementScriptFinished(taskId, moveScrId);
}

void ScriptMovement_UnfreezeObjectEvents(void)
{
    u8 taskId;

    taskId = GetMoveObjectsTaskId();
    if (taskId != TASK_NONE)
    {
        ScriptMovement_UnfreezeActiveObjects(taskId);
        DestroyTask(taskId);
    }
}

static void ScriptMovement_StartMoveObjects(u8 priority)
{
    u8 taskId;
    u8 i;

    taskId = CreateTask(ScriptMovement_MoveObjects, priority);

    for (i = 0; i < ARRAY_COUNT(sWalkToRoutes); i++)
        sWalkToRoutes[i].resumeScript = NULL;

    for (i = 1; i < NUM_TASK_DATA; i++)
        gTasks[taskId].data[i] = 0xFFFF;
}

static u8 GetMoveObjectsTaskId(void)
{
    return FindTaskIdByFunc(ScriptMovement_MoveObjects);
}

static bool8 ScriptMovement_TryAddNewMovement(u8 taskId, u8 objEventId, const u8 *movementScript)
{
    u8 moveScrId;

    moveScrId = GetMovementScriptIdFromObjectEventId(taskId, objEventId);
    if (moveScrId != OBJECT_EVENTS_COUNT)
    {
        if (IsMovementScriptFinished(taskId, moveScrId) == 0)
        {
            return TRUE;
        }
        else
        {
            ScriptMovement_AddNewMovement(taskId, moveScrId, objEventId, movementScript);
            return FALSE;
        }
    }
    moveScrId = GetMovementScriptIdFromObjectEventId(taskId, LOCALID_PLAYER);
    if (moveScrId == OBJECT_EVENTS_COUNT)
    {
        return TRUE;
    }
    else
    {
        ScriptMovement_AddNewMovement(taskId, moveScrId, objEventId, movementScript);
        return FALSE;
    }
}

static u8 GetMovementScriptIdFromObjectEventId(u8 taskId, u8 objEventId)
{
    u8 *moveScriptId;
    u8 i;

    moveScriptId = (u8 *)&gTasks[taskId].data[1];
    for (i = 0; i < OBJECT_EVENTS_COUNT; i++, moveScriptId++)
    {
        if (*moveScriptId == objEventId)
            return i;
    }
    return OBJECT_EVENTS_COUNT;
}

static void LoadObjectEventIdPtrFromMovementScript(u8 taskId, u8 moveScrId, u8 **pObjEventId)
{
    u8 i;

    *pObjEventId = (u8 *)&gTasks[taskId].data[1];
    for (i = 0; i < moveScrId; i++, (*pObjEventId)++)
        ;
}

static void SetObjectEventIdAtMovementScript(u8 taskId, u8 moveScrId, u8 objEventId)
{
    u8 *ptr;

    LoadObjectEventIdPtrFromMovementScript(taskId, moveScrId, &ptr);
    *ptr = objEventId;
}

static void LoadObjectEventIdFromMovementScript(u8 taskId, u8 moveScrId, u8 *objEventId)
{
    u8 *ptr;

    LoadObjectEventIdPtrFromMovementScript(taskId, moveScrId, &ptr);
    *objEventId = *ptr;
}

static void ClearMovementScriptFinished(u8 taskId, u8 moveScrId)
{
    u16 mask = ~gBitTable[moveScrId];

    gTasks[taskId].data[0] &= mask;
}

static void SetMovementScriptFinished(u8 taskId, u8 moveScrId)
{
    gTasks[taskId].data[0] |= gBitTable[moveScrId];
}

static bool8 IsMovementScriptFinished(u8 taskId, u8 moveScrId)
{
    u16 moveScriptFinished = (u16)gTasks[taskId].data[0] & gBitTable[moveScrId];

    if (moveScriptFinished != 0)
        return TRUE;
    else
        return FALSE;
}

static void SetMovementScript(u8 moveScrId, const u8 *movementScript)
{
    sMovementScripts[moveScrId] = movementScript;
}

static const u8 *GetMovementScript(u8 moveScrId)
{
    return sMovementScripts[moveScrId];
}

static void ScriptMovement_AddNewMovement(u8 taskId, u8 moveScrId, u8 objEventId, const u8 *movementScript)
{
    ClearMovementScriptFinished(taskId, moveScrId);
    SetMovementScript(moveScrId, movementScript);
    SetObjectEventIdAtMovementScript(taskId, moveScrId, objEventId);
}

static void ScriptMovement_UnfreezeActiveObjects(u8 taskId)
{
    u8 *pObjEventId;
    u8 i;

    pObjEventId = (u8 *)&gTasks[taskId].data[1];
    for (i = 0; i < OBJECT_EVENTS_COUNT; i++, pObjEventId++)
    {
        if (*pObjEventId != 0xFF)
            UnfreezeObjectEvent(&gObjectEvents[*pObjEventId]);
    }
}

static void ScriptMovement_MoveObjects(u8 taskId)
{
    u8 i;
    u8 objEventId;

    for (i = 0; i < OBJECT_EVENTS_COUNT; i++)
    {
        LoadObjectEventIdFromMovementScript(taskId, i, &objEventId);
        if (objEventId != 0xFF)
            ScriptMovement_TakeStep(taskId, i, objEventId, GetMovementScript(i));
    }
}

static bool8 FindRoute(struct ObjectEvent *obj, s16 targetX, s16 targetY, u8 *route)
{
    s16 mapWidth = gMapHeader.mapLayout->width;
    s16 mapHeight = gMapHeader.mapLayout->height;
    s16 startX = obj->currentCoords.x - MAP_OFFSET;
    s16 startY = obj->currentCoords.y - MAP_OFFSET;
    s16 minX = max(0, min((startX + targetX) / 2 - ROUTE_WINDOW / 2, mapWidth - ROUTE_WINDOW));
    s16 minY = max(0, min((startY + targetY) / 2 - ROUTE_WINDOW / 2, mapHeight - ROUTE_WINDOW));
    s16 width = min(mapWidth - minX, ROUTE_WINDOW);
    s16 height = min(mapHeight - minY, ROUTE_WINDOW);
    u8 savedTracked = obj->trackedByCamera;
    u8 savedBehavior = obj->currentMetatileBehavior;
    u8 savedElevation = obj->currentElevation;
    u16 area = width * height;
    u16 start, target, head, tail, tile;
    u16 *queue;
    u8 *cameFrom, *elevations, *distances;
    s16 i;

    if (startX < minX || startX >= minX + width || startY < minY || startY >= minY + height
     || targetX < minX || targetX >= minX + width || targetY < minY || targetY >= minY + height)
        return FALSE;

    queue = AllocZeroed(area * (sizeof(*queue) + 3));
    if (queue == NULL)
        return FALSE;
    cameFrom = (u8 *)&queue[area];
    elevations = &cameFrom[area];
    distances = &elevations[area];

    start = (startY - minY) * width + startX - minX;
    target = (targetY - minY) * width + targetX - minX;
    cameFrom[start] = ROUTE_START;
    elevations[start] = savedElevation;
    queue[0] = start;
    obj->trackedByCamera = FALSE;

    for (head = 0, tail = 1; head < tail && cameFrom[target] == DIR_NONE; head++)
    {
        s16 x, y;
        u8 tileElevation;

        tile = queue[head];
        if (distances[tile] == ROUTE_MAX_STEPS)
            break;
        x = minX + tile % width;
        y = minY + tile / width;
        tileElevation = MapGridGetElevationAt(x + MAP_OFFSET, y + MAP_OFFSET);
        obj->currentMetatileBehavior = MapGridGetMetatileBehaviorAt(x + MAP_OFFSET, y + MAP_OFFSET);
        obj->currentElevation = elevations[tile];

        for (i = -1; i < (s16)ARRAY_COUNT(sRouteDirs); i++)
        {
            u8 dir = i < 0 ? cameFrom[tile] : sRouteDirs[i];
            u8 nextElevation;
            s16 nextX, nextY;
            u16 next;

            if (dir == ROUTE_START)
                continue;
            nextX = x + sRouteDx[dir];
            nextY = y + sRouteDy[dir];
            if (nextX < minX || nextX >= minX + width || nextY < minY || nextY >= minY + height)
                continue;
            next = (nextY - minY) * width + nextX - minX;
            if (cameFrom[next] != DIR_NONE
             || GetCollisionFlagsAtCoords(obj, nextX + MAP_OFFSET, nextY + MAP_OFFSET, dir) & ROUTE_BLOCKING_COLLISION)
                continue;
            nextElevation = MapGridGetElevationAt(nextX + MAP_OFFSET, nextY + MAP_OFFSET);
            cameFrom[next] = dir;
            distances[next] = distances[tile] + 1;
            elevations[next] = nextElevation == ELEVATION_MULTI_LEVEL || tileElevation == ELEVATION_MULTI_LEVEL ? elevations[tile] : nextElevation;
            queue[tail++] = next;
        }
    }

    obj->trackedByCamera = savedTracked;
    obj->currentMetatileBehavior = savedBehavior;
    obj->currentElevation = savedElevation;

    if (cameFrom[target] == DIR_NONE)
    {
        Free(queue);
        return FALSE;
    }
    route[distances[target]] = MOVEMENT_ACTION_WALKED;
    for (tile = target; tile != start; tile -= sRouteDy[cameFrom[tile]] * width + sRouteDx[cameFrom[tile]])
        route[distances[tile] - 1] = GetWalkNormalMovementAction(cameFrom[tile]);
    Free(queue);
    return TRUE;
}

static const u8 *StartWalkTo(struct ObjectEvent *obj, const u8 *movementScript)
{
    u8 i;

    for (i = 0; i < ARRAY_COUNT(sWalkToRoutes); i++)
    {
        struct WalkToRoute *route = &sWalkToRoutes[i];

        if (route->resumeScript != NULL)
            continue;
        if (!FindRoute(obj, movementScript[1], movementScript[2], route->steps))
            return sMovementEnd;
        route->resumeScript = movementScript + 3;
        return route->steps;
    }
    return movementScript;
}

static const u8 *FinishWalkTo(const u8 *movementScript)
{
    struct WalkToRoute *route = sWalkToRoutes;
    const u8 *resumeScript;

    while (movementScript < route->steps || movementScript >= route->steps + sizeof(route->steps))
        route++;
    resumeScript = route->resumeScript;
    route->resumeScript = NULL;
    return resumeScript;
}

static void ScriptMovement_TakeStep(u8 taskId, u8 moveScrId, u8 objEventId, const u8 *movementScript)
{
    u8 nextMoveActionId;

    if (ObjectEventIsHeldMovementActive(&gObjectEvents[objEventId])
     && !ObjectEventClearHeldMovementIfFinished(&gObjectEvents[objEventId]))
        return;

    if (*movementScript == MOVEMENT_ACTION_WALKED)
        movementScript = FinishWalkTo(movementScript);
    if (*movementScript == MOVEMENT_ACTION_WALK_TO)
        movementScript = StartWalkTo(&gObjectEvents[objEventId], movementScript);
    SetMovementScript(moveScrId, movementScript);

    nextMoveActionId = *movementScript;
    if (nextMoveActionId == MOVEMENT_ACTION_WALK_TO || nextMoveActionId == MOVEMENT_ACTION_WALKED)
        return;
    if (nextMoveActionId == MOVEMENT_ACTION_STEP_END)
    {
        SetMovementScriptFinished(taskId, moveScrId);
        FreezeObjectEvent(&gObjectEvents[objEventId]);
    }
    else
    {
        if (!ObjectEventSetHeldMovement(&gObjectEvents[objEventId], nextMoveActionId))
        {
            movementScript++;
            SetMovementScript(moveScrId, movementScript);
        }
    }
}

