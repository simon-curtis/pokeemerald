#ifndef GUARD_CONSTANTS_FLAGS_H
#define GUARD_CONSTANTS_FLAGS_H

#define FLAG_TEMP_1         0x1
#define FLAG_UNUSED_0x020   0x20 // Unused Flag
#define FLAG_STORY_ONLY     0x50
#define FLAG_PLOT_DONE      0x51
#define FLAG_RANGE_1        0x52
#define FLAG_RANGE_2        0x53
#define FLAG_RANGE_3        0x54
#define FLAG_ALIASED        0x55
#define FLAG_ALIAS          FLAG_ALIASED
#define FLAG_BADGE01_GET    0x60

#define FLAG_HIDDEN_ITEMS_START 0x1F4
#define FLAG_HIDDEN_ITEM_TOWN_A_POTION  (FLAG_HIDDEN_ITEMS_START + 0x02)

#define SYSTEM_FLAGS        0x860
#define FLAG_SYS_KEPT       (SYSTEM_FLAGS + 0x0)

#endif
