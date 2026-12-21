#ifndef GUARD_CONSTANTS_MAPS_H
#define GUARD_CONSTANTS_MAPS_H

#include "map_groups.h"

#define MAP_GROUP(map) (map >> 8)
#define MAP_NUM(map) (map & 0xFF)

#endif
