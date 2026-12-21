#ifndef GUARD_CONSTANTS_FLAGS_H
#define GUARD_CONSTANTS_FLAGS_H

#include "constants/opponents.h"
#include "constants/rematches.h"

// Temporary Flags
// These temporary flags are are cleared every time a map is loaded. They are used
// for things like shortening an NPCs introduction text if the player already spoke
// to them once.
#define TEMP_FLAGS_START 0x0
#define FLAG_TEMP_1      (TEMP_FLAGS_START + 0x1)
#define FLAG_TEMP_2      (TEMP_FLAGS_START + 0x2)
#define FLAG_TEMP_3      (TEMP_FLAGS_START + 0x3)
#define FLAG_TEMP_4      (TEMP_FLAGS_START + 0x4)
#define FLAG_TEMP_5      (TEMP_FLAGS_START + 0x5)  // Unused Flag
#define FLAG_TEMP_6      (TEMP_FLAGS_START + 0x6)  // Unused Flag
#define FLAG_TEMP_7      (TEMP_FLAGS_START + 0x7)  // Unused Flag
#define FLAG_TEMP_8      (TEMP_FLAGS_START + 0x8)  // Unused Flag
#define FLAG_TEMP_9      (TEMP_FLAGS_START + 0x9)  // Unused Flag
#define FLAG_TEMP_A      (TEMP_FLAGS_START + 0xA)  // Unused Flag
#define FLAG_TEMP_B      (TEMP_FLAGS_START + 0xB)  // Unused Flag
#define FLAG_TEMP_C      (TEMP_FLAGS_START + 0xC)  // Unused Flag
#define FLAG_TEMP_D      (TEMP_FLAGS_START + 0xD)  // Unused Flag
#define FLAG_TEMP_E      (TEMP_FLAGS_START + 0xE)  // Unused Flag
#define FLAG_TEMP_F      (TEMP_FLAGS_START + 0xF)  // Unused Flag
#define FLAG_TEMP_10     (TEMP_FLAGS_START + 0x10) // Unused Flag
#define FLAG_TEMP_11     (TEMP_FLAGS_START + 0x11)
#define FLAG_TEMP_12     (TEMP_FLAGS_START + 0x12)
#define FLAG_TEMP_13     (TEMP_FLAGS_START + 0x13)
#define FLAG_TEMP_14     (TEMP_FLAGS_START + 0x14)
#define FLAG_TEMP_15     (TEMP_FLAGS_START + 0x15)
#define FLAG_TEMP_16     (TEMP_FLAGS_START + 0x16)
#define FLAG_TEMP_17     (TEMP_FLAGS_START + 0x17)
#define FLAG_TEMP_18     (TEMP_FLAGS_START + 0x18)
#define FLAG_TEMP_19     (TEMP_FLAGS_START + 0x19)
#define FLAG_TEMP_1A     (TEMP_FLAGS_START + 0x1A)
#define FLAG_TEMP_1B     (TEMP_FLAGS_START + 0x1B)
#define FLAG_TEMP_1C     (TEMP_FLAGS_START + 0x1C)
#define FLAG_TEMP_1D     (TEMP_FLAGS_START + 0x1D)
#define FLAG_TEMP_1E     (TEMP_FLAGS_START + 0x1E)
#define FLAG_TEMP_1F     (TEMP_FLAGS_START + 0x1F)
#define TEMP_FLAGS_END   FLAG_TEMP_1F
#define NUM_TEMP_FLAGS   (TEMP_FLAGS_END - TEMP_FLAGS_START + 1)

#define FLAG_UNUSED_0x020    0x20 // Unused Flag
#define FLAG_UNUSED_0x021    0x21 // Unused Flag
#define FLAG_UNUSED_0x022    0x22 // Unused Flag
#define FLAG_UNUSED_0x023    0x23 // Unused Flag
#define FLAG_UNUSED_0x024    0x24 // Unused Flag
#define FLAG_UNUSED_0x025    0x25 // Unused Flag
#define FLAG_UNUSED_0x026    0x26 // Unused Flag
#define FLAG_UNUSED_0x027    0x27 // Unused Flag
#define FLAG_UNUSED_0x028    0x28 // Unused Flag
#define FLAG_UNUSED_0x029    0x29 // Unused Flag
#define FLAG_UNUSED_0x02A    0x2A // Unused Flag
#define FLAG_UNUSED_0x02B    0x2B // Unused Flag
#define FLAG_UNUSED_0x02C    0x2C // Unused Flag
#define FLAG_UNUSED_0x02D    0x2D // Unused Flag
#define FLAG_UNUSED_0x02E    0x2E // Unused Flag
#define FLAG_UNUSED_0x02F    0x2F // Unused Flag
#define FLAG_UNUSED_0x030    0x30 // Unused Flag
#define FLAG_UNUSED_0x031    0x31 // Unused Flag
#define FLAG_UNUSED_0x032    0x32 // Unused Flag
#define FLAG_UNUSED_0x033    0x33 // Unused Flag
#define FLAG_UNUSED_0x034    0x34 // Unused Flag
#define FLAG_UNUSED_0x035    0x35 // Unused Flag
#define FLAG_UNUSED_0x036    0x36 // Unused Flag
#define FLAG_UNUSED_0x037    0x37 // Unused Flag
#define FLAG_UNUSED_0x038    0x38 // Unused Flag
#define FLAG_UNUSED_0x039    0x39 // Unused Flag
#define FLAG_UNUSED_0x03A    0x3A // Unused Flag
#define FLAG_UNUSED_0x03B    0x3B // Unused Flag
#define FLAG_UNUSED_0x03C    0x3C // Unused Flag
#define FLAG_UNUSED_0x03D    0x3D // Unused Flag
#define FLAG_UNUSED_0x03E    0x3E // Unused Flag
#define FLAG_UNUSED_0x03F    0x3F // Unused Flag
#define FLAG_UNUSED_0x040    0x40 // Unused Flag
#define FLAG_UNUSED_0x041    0x41 // Unused Flag
#define FLAG_UNUSED_0x042    0x42 // Unused Flag
#define FLAG_UNUSED_0x043    0x43 // Unused Flag
#define FLAG_UNUSED_0x044    0x44 // Unused Flag
#define FLAG_UNUSED_0x045    0x45 // Unused Flag
#define FLAG_UNUSED_0x046    0x46 // Unused Flag
#define FLAG_UNUSED_0x047    0x47 // Unused Flag
#define FLAG_UNUSED_0x048    0x48 // Unused Flag
#define FLAG_UNUSED_0x049    0x49 // Unused Flag
#define FLAG_UNUSED_0x04A    0x4A // Unused Flag
#define FLAG_UNUSED_0x04B    0x4B // Unused Flag
#define FLAG_UNUSED_0x04C    0x4C // Unused Flag
#define FLAG_UNUSED_0x04D    0x4D // Unused Flag
#define FLAG_UNUSED_0x04E    0x4E // Unused Flag
#define FLAG_UNUSED_0x04F    0x4F // Unused Flag

// Scripts
#define FLAG_UNUSED_0x050                        0x50 // Unused Flag
#define FLAG_UNUSED_0x051                        0x51 // Unused Flag
#define FLAG_UNUSED_0x052                        0x52 // Unused Flag
#define FLAG_LEGENDARIES_IN_SOOTOPOLIS           0x53

#define FLAG_UNUSED_0x054                    0x54  // Unused Flag
#define FLAG_UNUSED_0x055                    0x55  // Unused Flag

#define FLAG_UNUSED_0x056                    0x56 // Unused Flag
#define FLAG_UNUSED_0x057                    0x57 // Unused Flag
#define FLAG_UNUSED_0x058                    0x58 // Unused Flag
#define FLAG_UNUSED_0x059                    0x59 // Unused Flag
#define FLAG_UNUSED_0x05A                    0x5A // Unused Flag
#define FLAG_WATTSON_REMATCH_AVAILABLE       0x5B
#define FLAG_UNUSED_0x05C                    0x5C // Unused Flag
#define FLAG_UNUSED_0x05D                    0x5D // Unused Flag
#define FLAG_UNUSED_0x05E                    0x5E // Unused Flag
#define FLAG_UNUSED_0x05F                    0x5F // Unused Flag
#define FLAG_RECEIVED_SECRET_POWER           0x60
#define FLAG_MET_TEAM_AQUA_HARBOR            0x61
#define FLAG_UNUSED_0x062                    0x62 // Unused Flag
#define FLAG_UNUSED_0x063                    0x63 // Unused Flag
#define FLAG_UNUSED_0x064                    0x64 // Unused Flag
#define FLAG_UNUSED_0x065                    0x65 // Unused Flag
#define FLAG_UNUSED_0x066                    0x66 // Unused Flag
#define FLAG_UNUSED_0x067                    0x67 // Unused Flag

#define FLAG_UNUSED_0x068                    0x68  // Unused Flag

#define FLAG_UNUSED_0x069                    0x69 // Unused Flag
#define FLAG_RECEIVED_HM_STRENGTH            0x6A
#define FLAG_UNUSED_0x06B                    0x6B // Unused Flag
#define FLAG_WHITEOUT_TO_LAVARIDGE           0x6C // Set after defeating Flannery, so the player cant white out from poison before receiving Go Goggles
#define FLAG_UNUSED_0x06D                    0x6D // Unused Flag
#define FLAG_UNUSED_0x06E                    0x6E // Unused Flag
#define FLAG_GROUDON_AWAKENED_MAGMA_HIDEOUT  0x6F
#define FLAG_TEAM_AQUA_ESCAPED_IN_SUBMARINE  0x70
#define FLAG_UNUSED_RS_LEGENDARY_BATTLE_DONE 0x71 // Unused Flag. Used in R/S to indicate whether player defeated or caught Groudon/Kyogre in Cave of Origin.
#define FLAG_SCOTT_CALL_BATTLE_FRONTIER      0x72 // Used in order to activate a phone call from Scott, inviting the player to the SS Tidal.
#define FLAG_UNUSED_0x073                    0x73 // Unused Flag
#define FLAG_UNUSED_0x074                    0x74 // Unused Flag
#define FLAG_DEFEATED_MAGMA_SPACE_CENTER     0x75 // Set when Team Magma is defeated at Mossdeep's Space Center.
#define FLAG_UNUSED_0x076                    0x76 // Unused Flag

#define FLAG_CANCEL_BATTLE_ROOM_CHALLENGE    0x77

#define FLAG_LANDMARK_MIRAGE_TOWER           0x78
#define FLAG_UNUSED_0x079                    0x79 // Unused Flag
#define FLAG_UNUSED_0x07A                    0x7A // Unused Flag
#define FLAG_UNUSED_0x07B                    0x7B // Unused Flag
#define FLAG_UNUSED_0x07C                    0x7C // Unused Flag
#define FLAG_UNUSED_0x07D                    0x7D // Unused Flag
#define FLAG_DEFEATED_WALLY_VICTORY_ROAD     0x7E
#define FLAG_UNUSED_0x07F                    0x7F // Unused Flag
#define FLAG_ENABLE_ROXANNE_FIRST_CALL       0x80 // Set after defeating Brawly. This will activate a call with Roxanne in order to register her.
#define FLAG_KYOGRE_ESCAPED_SEAFLOOR_CAVERN  0x81
#define FLAG_UNUSED_0x082                    0x82 // Unused Flag
#define FLAG_UNUSED_0x083                    0x83 // Unused Flag
#define FLAG_UNUSED_0x084                    0x84 // Unused Flag
#define FLAG_UNUSED_0x085                    0x85 // Unused Flag
#define FLAG_PENDING_DAYCARE_EGG             0x86
#define FLAG_UNUSED_0x087                    0x87 // Unused Flag
#define FLAG_ENABLE_FIRST_WALLY_POKENAV_CALL 0x88 // Set after defeating Wally outside Mauville Gym. Will activate a call later to register Wally.
#define FLAG_UNUSED_0x089                    0x89 // Unused Flag
#define FLAG_SCOTT_CALL_FORTREE_GYM          0x8A // Triggers call from Scott after defeating Winona
#define FLAG_DEFEATED_EVIL_TEAM_MT_CHIMNEY   0x8B
#define FLAG_UNUSED_0x08C                    0x8C // Unused Flag
#define FLAG_UNUSED_0x08D                    0x8D // Unused Flag
#define FLAG_UNUSED_0x08E                    0x8E // Unused Flag
#define FLAG_UNUSED_0x08F                    0x8F // Unused Flag
#define FLAG_UNUSED_0x090                    0x90 // Unused Flag
#define FLAG_CAUGHT_LUGIA                    0x91
#define FLAG_CAUGHT_HO_OH                    0x92
#define FLAG_UNUSED_0x093                    0x93 // Unused Flag
#define FLAG_UNUSED_0x094                    0x94 // Unused Flag
#define FLAG_DELIVERED_DEVON_GOODS           0x95
#define FLAG_UNUSED_0x096                    0x96 // Unused Flag
#define FLAG_RECEIVED_CASTFORM               0x97
#define FLAG_UNUSED_0x098                    0x98 // Unused Flag
#define FLAG_UNUSED_0x099                    0x99 // Unused Flag
#define FLAG_UNUSED_0x09A                    0x9A // Unused Flag
#define FLAG_UNUSED_0x09B                    0x9B // Unused Flag
#define FLAG_UNUSED_0x09C                    0x9C // Unused Flag
#define FLAG_FORCE_MIRAGE_TOWER_VISIBLE      0x9D
#define FLAG_UNUSED_0x09E                    0x9E // Unused Flag
#define FLAG_UNUSED_0x09F                                0x9F // Unused Flag
#define FLAG_UNUSED_0x0A0                    0xA0 // Unused Flag
#define FLAG_UNUSED_0x0A1                    0xA1 // Unused Flag
#define FLAG_UNUSED_0x0A2                    0xA2 // Unused Flag
#define FLAG_UNUSED_0x0A3                    0xA3 // Unused Flag
#define FLAG_UNUSED_0x0A4                    0xA4 // Unused Flag
#define FLAG_UNUSED_0x0A5                    0xA5 // Unused Flag
#define FLAG_UNUSED_0x0A6                    0xA6 // Unused Flag
#define FLAG_UNUSED_0x0A7                    0xA7 // Unused Flag
#define FLAG_UNUSED_0x0A8                    0xA8 // Unused Flag
#define FLAG_UNUSED_0x0A9                    0xA9 // Unused Flag
#define FLAG_UNUSED_0x0AA                    0xAA // Unused Flag
#define FLAG_UNUSED_0x0AB                    0xAB // Unused Flag
#define FLAG_UNUSED_0x0AC                    0xAC // Unused Flag
#define FLAG_HIDE_SECRET_BASE_TRAINER        0xAD
#define FLAG_DECORATION_1                    0xAE
#define FLAG_DECORATION_2                    0xAF
#define FLAG_DECORATION_3                    0xB0
#define FLAG_DECORATION_4                    0xB1
#define FLAG_DECORATION_5                    0xB2
#define FLAG_DECORATION_6                    0xB3
#define FLAG_DECORATION_7                    0xB4
#define FLAG_DECORATION_8                    0xB5
#define FLAG_DECORATION_9                    0xB6
#define FLAG_DECORATION_10                   0xB7
#define FLAG_DECORATION_11                   0xB8
#define FLAG_DECORATION_12                   0xB9
#define FLAG_DECORATION_13                   0xBA
#define FLAG_DECORATION_14                   0xBB
#define FLAG_RECEIVED_POKENAV                0xBC
#define FLAG_DELIVERED_STEVEN_LETTER         0xBD
#define FLAG_UNUSED_0x0BE                    0xBE // Unused Flag
#define FLAG_UNUSED_0x0BF                    0xBF // Unused Flag
#define FLAG_UNUSED_0x0C0                    0xC0 // Unused Flag
#define FLAG_UNUSED_0x0C1                    0xC1 // Unused Flag
#define FLAG_UNUSED_0x0C2                    0xC2 // Unused Flag
#define FLAG_UNUSED_0x0C3                    0xC3 // Unused Flag
#define FLAG_UNUSED_0x0C4                    0xC4 // Unused Flag
#define FLAG_UNUSED_0x0C5                    0xC5 // Unused Flag
#define FLAG_UNUSED_0x0C6                    0xC6 // Unused Flag
#define FLAG_RUSTURF_TUNNEL_OPENED           0xC7
#define FLAG_UNUSED_0x0C8                    0xC8 // Unused Flag
#define FLAG_UNUSED_0x0C9                    0xC9 // Unused Flag
#define FLAG_UNUSED_0x0CA                    0xCA // Unused Flag
#define FLAG_UNUSED_0x0CB                    0xCB // Unused Flag
#define FLAG_UNUSED_0x0CC                    0xCC // Unused Flag
#define FLAG_UNUSED_0x0CD                           0xCD // Unused Flag
#define FLAG_UNUSED_0x0CE                    0xCE // Unused Flag
#define FLAG_MET_ARCHIE_METEOR_FALLS         0xCF
#define FLAG_UNUSED_0x0D0                    0xD0 // Unused Flag
#define FLAG_UNUSED_0x0D1                    0xD1 // Unused Flag
#define FLAG_UNUSED_0x0D2                    0xD2 // Unused Flag
#define FLAG_UNUSED_0x0D3                    0xD3 // Unused Flag
#define FLAG_RECEIVED_RED_OR_BLUE_ORB        0xD4
#define FLAG_UNUSED_0x0D5                    0xD5 // Unused Flag
#define FLAG_ENABLE_WALLY_MATCH_CALL         0xD6
#define FLAG_ENABLE_SCOTT_MATCH_CALL         0xD7
#define FLAG_ENABLE_MOM_MATCH_CALL           0xD8
#define FLAG_UNUSED_0x0D9                    0xD9 // Unused Flag
#define FLAG_UNUSED_0x0DA                    0xDA // Unused Flag
#define FLAG_UNUSED_0x0DB                    0xDB // Unused Flag

#define FLAG_NEVER_SET_0x0DC                 0xDC // This flag is read, but never written to

#define FLAG_UNUSED_0x0DD                    0xDD // Unused Flag
#define FLAG_UNUSED_0x0DE                    0xDE // Unused Flag
#define FLAG_UNUSED_0x0DF                    0xDF // Unused Flag
#define FLAG_UNUSED_0x0E0                    0xE0 // Unused Flag
#define FLAG_UNUSED_0x0E1                    0xE1 // Unused Flag
#define FLAG_UNUSED_0x0E2                    0xE2 // Unused Flag
#define FLAG_UNUSED_0x0E3                    0xE3 // Unused Flag
#define FLAG_UNUSED_0x0E4                    0xE4 // Unused Flag
#define FLAG_UNUSED_0x0E5                    0xE5 // Unused Flag
#define FLAG_UNUSED_0x0E6                    0xE6 // Unused Flag
#define FLAG_UNUSED_0x0E7                    0xE7 // Unused Flag
#define FLAG_UNUSED_0x0E8                    0xE8 // Unused Flag

#define FLAG_UNUSED_0x0E9                    0xE9 // Unused Flag

#define FLAG_UNUSED_0x0EA                    0xEA // Unused Flag
#define FLAG_UNUSED_0x0EB                    0xEB // Unused Flag
#define FLAG_UNUSED_0x0EC                    0xEC // Unused Flag
#define FLAG_UNUSED_0x0ED                    0xED // Unused Flag
#define FLAG_UNUSED_0x0EE                    0xEE // Unused Flag
#define FLAG_UNUSED_0x0EF                    0xEF // Unused Flag
#define FLAG_UNUSED_0x0F0                    0xF0 // Unused Flag
#define FLAG_UNUSED_0x0F1                    0xF1 // Unused Flag
#define FLAG_UNUSED_0x0F2                    0xF2 // Unused Flag
#define FLAG_UNUSED_0x0F3                    0xF3 // Unused Flag
#define FLAG_UNUSED_0x0F4                    0xF4 // Unused Flag
#define FLAG_UNUSED_0x0F5                    0xF5 // Unused Flag
#define FLAG_UNUSED_0x0F6                    0xF6 // Unused Flag
#define FLAG_UNUSED_0x0F7                    0xF7 // Unused Flag
#define FLAG_UNUSED_0x0F8                    0xF8 // Unused Flag
#define FLAG_UNUSED_0x0F9                    0xF9 // Unused Flag
#define FLAG_UNUSED_0x0FA                    0xFA // Unused Flag
#define FLAG_UNUSED_0x0FB                    0xFB // Unused Flag
#define FLAG_UNUSED_0x0FC                    0xFC // Unused Flag
#define FLAG_ENABLE_RIVAL_MATCH_CALL         0xFD
#define FLAG_UNUSED_0x0FE                    0xFE // Unused Flag
#define FLAG_LATIOS_OR_LATIAS_ROAMING        0xFF
#define FLAG_UNUSED_0x100                    0x100 // Unused Flag
#define FLAG_UNUSED_0x101                    0x101 // Unused Flag
#define FLAG_UNUSED_0x102                    0x102 // Unused Flag
#define FLAG_UNUSED_0x103                    0x103 // Unused Flag
#define FLAG_UNUSED_0x104                    0x104 // Unused Flag
#define FLAG_UNUSED_0x105                    0x105 // Unused Flag
#define FLAG_UNUSED_0x106                    0x106 // Unused Flag
#define FLAG_UNUSED_0x107                    0x107 // Unused Flag
#define FLAG_UNUSED_0x108                    0x108 // Unused Flag
#define FLAG_UNUSED_0x109                    0x109 // Unused Flag
#define FLAG_UNUSED_0x10A                    0x10A // Unused Flag
#define FLAG_UNUSED_0x10B                    0x10B // Unused Flag
#define FLAG_SECRET_BASE_REGISTRY_ENABLED    0x10C
#define FLAG_UNUSED_0x10D                    0x10D // Unused Flag
#define FLAG_UNUSED_0x10E                    0x10E // Unused Flag
#define FLAG_UNUSED_0x10F                    0x10F // Unused Flag
#define FLAG_RECEIVED_EXP_SHARE              0x110
#define FLAG_POKERUS_EXPLAINED               0x111
#define FLAG_UNUSED_0x112                    0x112 // Unused Flag
#define FLAG_UNUSED_0x113                    0x113 // Unused Flag
#define FLAG_UNUSED_0x114                    0x114 // Unused Flag
#define FLAG_UNUSED_0x115                    0x115 // Unused Flag
#define FLAG_UNUSED_0x116                    0x116 // Unused Flag
#define FLAG_UNUSED_0x117                    0x117 // Unused Flag
#define FLAG_UNUSED_0x118                    0x118 // Unused Flag
#define FLAG_ENABLE_PROF_BIRCH_MATCH_CALL    0x119
#define FLAG_UNUSED_0x11A                    0x11A // Unused Flag
#define FLAG_UNUSED_0x11B                    0x11B // Unused Flag
#define FLAG_UNUSED_0x11C                    0x11C // Unused Flag
#define FLAG_UNUSED_0x11D                    0x11D // Unused Flag
#define FLAG_UNUSED_0x11E                    0x11E // Unused Flag
#define FLAG_UNUSED_0x11F                    0x11F // Unused Flag
#define FLAG_UNUSED_0x120                    0x120 // Unused Flag
#define FLAG_UNUSED_0x121                    0x121 // Unused Flag
#define FLAG_UNUSED_0x122                    0x122 // Unused Flag
#define FLAG_UNUSED_0x123                    0x123 // Unused Flag
#define FLAG_UNUSED_0x124                    0x124 // Unused Flag
#define FLAG_UNUSED_0x125                      0x125 // Unused Flag
#define FLAG_UNUSED_0x126                    0x126 // Unused Flag
#define FLAG_UNUSED_0x127                    0x127 // Unused Flag
#define FLAG_PETALBURG_MART_EXPANDED_ITEMS   0x128
#define FLAG_UNUSED_0x129                    0x129 // Unused Flag
#define FLAG_UNUSED_0x12A                    0x12A // Unused Flag
#define FLAG_UNUSED_0x12B                    0x12B // Unused Flag
#define FLAG_UNUSED_0x12C                    0x12C // Unused Flag
#define FLAG_UNUSED_0x12D                    0x12D // Unused Flag
#define FLAG_UNUSED_0x12E                    0x12E // Unused Flag
#define FLAG_HAS_MATCH_CALL                  0x12F
#define FLAG_ADDED_MATCH_CALL_TO_POKENAV     0x130
#define FLAG_REGISTERED_STEVEN_POKENAV       0x131
#define FLAG_ENABLE_NORMAN_MATCH_CALL        0x132
#define FLAG_UNUSED_0x133                    0x133 // Unused Flag
#define FLAG_UNUSED_0x134                    0x134 // Unused Flag
#define FLAG_UNUSED_0x135                    0x135 // Unused Flag
#define FLAG_UNUSED_0x136                    0x136 // Unused Flag
#define FLAG_UNUSED_0x137                    0x137 // Unused Flag
#define FLAG_UNUSED_0x138                    0x138 // Unused Flag
#define FLAG_UNUSED_0x139                    0x139 // Unused Flag
#define FLAG_RECEIVED_AURORA_TICKET          0x13A
#define FLAG_RECEIVED_MYSTIC_TICKET          0x13B
#define FLAG_RECEIVED_OLD_SEA_MAP            0x13C
#define FLAG_WONDER_CARD_UNUSED_1            0x13D // These Wonder Card flags are referenced but never set
#define FLAG_WONDER_CARD_UNUSED_2            0x13E
#define FLAG_WONDER_CARD_UNUSED_3            0x13F
#define FLAG_WONDER_CARD_UNUSED_4            0x140
#define FLAG_WONDER_CARD_UNUSED_5            0x141
#define FLAG_WONDER_CARD_UNUSED_6            0x142
#define FLAG_WONDER_CARD_UNUSED_7            0x143
#define FLAG_WONDER_CARD_UNUSED_8            0x144
#define FLAG_WONDER_CARD_UNUSED_9            0x145
#define FLAG_WONDER_CARD_UNUSED_10           0x146
#define FLAG_WONDER_CARD_UNUSED_11           0x147
#define FLAG_WONDER_CARD_UNUSED_12           0x148
#define FLAG_WONDER_CARD_UNUSED_13           0x149
#define FLAG_WONDER_CARD_UNUSED_14           0x14A
#define FLAG_WONDER_CARD_UNUSED_15           0x14B
#define FLAG_WONDER_CARD_UNUSED_16           0x14C
#define FLAG_WONDER_CARD_UNUSED_17           0x14D
#define NUM_WONDER_CARD_FLAGS                (1 + FLAG_WONDER_CARD_UNUSED_17 - FLAG_RECEIVED_AURORA_TICKET)

#define FLAG_MIRAGE_TOWER_VISIBLE            0x14E
#define FLAG_UNUSED_0x14F                    0x14F // Unused Flag
#define FLAG_UNUSED_0x150                    0x150 // Unused Flag
#define FLAG_UNUSED_0x151                    0x151 // Unused Flag

#define FLAG_CHOSEN_MULTI_BATTLE_NPC_PARTNER 0x152

#define FLAG_UNUSED_0x153                    0x153 // Unused Flag
#define FLAG_UNUSED_0x154                    0x154 // Unused Flag
#define FLAG_UNUSED_0x155                    0x155 // Unused Flag
#define FLAG_UNUSED_0x156                    0x156 // Unused Flag
#define FLAG_UNUSED_0x157                    0x157 // Unused Flag
#define FLAG_ENABLE_MR_STONE_POKENAV         0x158
#define FLAG_NURSE_MENTIONS_GOLD_CARD        0x159
#define FLAG_UNUSED_0x15A                    0x15A // Unused Flag
#define FLAG_UNUSED_0x15B                    0x15B // Unused Flag

// Flags for whether a rematchable trainer has been registered in the player's Match Call.
// Most are used implicitly by adding their REMATCH_* id to TRAINER_REGISTERED_FLAGS_START.
// Some Match Call entries (like those for gym leaders, Wally, and all non-trainer NPCs like Prof. Birch)
// have their own separate flag that needs to be set to be enabled; see src/pokenav_match_call_data.c
#define TRAINER_REGISTERED_FLAGS_START       0x15C
#define FLAG_REGISTERED_ROSE                 (TRAINER_REGISTERED_FLAGS_START + REMATCH_ROSE)
#define FLAG_REGISTERED_ANDRES               (TRAINER_REGISTERED_FLAGS_START + REMATCH_ANDRES)
#define FLAG_REGISTERED_DUSTY                (TRAINER_REGISTERED_FLAGS_START + REMATCH_DUSTY)
#define FLAG_REGISTERED_LOLA                 (TRAINER_REGISTERED_FLAGS_START + REMATCH_LOLA)
#define FLAG_REGISTERED_RICKY                (TRAINER_REGISTERED_FLAGS_START + REMATCH_RICKY)
#define FLAG_REGISTERED_LILA_AND_ROY         (TRAINER_REGISTERED_FLAGS_START + REMATCH_LILA_AND_ROY)
#define FLAG_REGISTERED_CRISTIN              (TRAINER_REGISTERED_FLAGS_START + REMATCH_CRISTIN)
#define FLAG_REGISTERED_BROOKE               (TRAINER_REGISTERED_FLAGS_START + REMATCH_BROOKE)
#define FLAG_REGISTERED_WILTON               (TRAINER_REGISTERED_FLAGS_START + REMATCH_WILTON)
#define FLAG_REGISTERED_VALERIE              (TRAINER_REGISTERED_FLAGS_START + REMATCH_VALERIE)
#define FLAG_REGISTERED_CINDY                (TRAINER_REGISTERED_FLAGS_START + REMATCH_CINDY)
#define FLAG_REGISTERED_THALIA               (TRAINER_REGISTERED_FLAGS_START + REMATCH_THALIA)
#define FLAG_REGISTERED_JESSICA              (TRAINER_REGISTERED_FLAGS_START + REMATCH_JESSICA)
#define FLAG_REGISTERED_WINSTON              (TRAINER_REGISTERED_FLAGS_START + REMATCH_WINSTON)
#define FLAG_REGISTERED_STEVE                (TRAINER_REGISTERED_FLAGS_START + REMATCH_STEVE)
#define FLAG_REGISTERED_TONY                 (TRAINER_REGISTERED_FLAGS_START + REMATCH_TONY)
#define FLAG_REGISTERED_NOB                  (TRAINER_REGISTERED_FLAGS_START + REMATCH_NOB)
#define FLAG_REGISTERED_KOJI                 (TRAINER_REGISTERED_FLAGS_START + REMATCH_KOJI)
#define FLAG_REGISTERED_FERNANDO             (TRAINER_REGISTERED_FLAGS_START + REMATCH_FERNANDO)
#define FLAG_REGISTERED_DALTON               (TRAINER_REGISTERED_FLAGS_START + REMATCH_DALTON)
#define FLAG_REGISTERED_BERNIE               (TRAINER_REGISTERED_FLAGS_START + REMATCH_BERNIE)
#define FLAG_REGISTERED_ETHAN                (TRAINER_REGISTERED_FLAGS_START + REMATCH_ETHAN)
#define FLAG_REGISTERED_JOHN_AND_JAY         (TRAINER_REGISTERED_FLAGS_START + REMATCH_JOHN_AND_JAY)
#define FLAG_REGISTERED_JEFFREY              (TRAINER_REGISTERED_FLAGS_START + REMATCH_JEFFREY)
#define FLAG_REGISTERED_CAMERON              (TRAINER_REGISTERED_FLAGS_START + REMATCH_CAMERON)
#define FLAG_REGISTERED_JACKI                (TRAINER_REGISTERED_FLAGS_START + REMATCH_JACKI)
#define FLAG_REGISTERED_WALTER               (TRAINER_REGISTERED_FLAGS_START + REMATCH_WALTER)
#define FLAG_REGISTERED_KAREN                (TRAINER_REGISTERED_FLAGS_START + REMATCH_KAREN)
#define FLAG_REGISTERED_JERRY                (TRAINER_REGISTERED_FLAGS_START + REMATCH_JERRY)
#define FLAG_REGISTERED_ANNA_AND_MEG         (TRAINER_REGISTERED_FLAGS_START + REMATCH_ANNA_AND_MEG)
#define FLAG_REGISTERED_ISABEL               (TRAINER_REGISTERED_FLAGS_START + REMATCH_ISABEL)
#define FLAG_REGISTERED_MIGUEL               (TRAINER_REGISTERED_FLAGS_START + REMATCH_MIGUEL)
#define FLAG_REGISTERED_TIMOTHY              (TRAINER_REGISTERED_FLAGS_START + REMATCH_TIMOTHY)
#define FLAG_REGISTERED_SHELBY               (TRAINER_REGISTERED_FLAGS_START + REMATCH_SHELBY)
#define FLAG_REGISTERED_CALVIN               (TRAINER_REGISTERED_FLAGS_START + REMATCH_CALVIN)
#define FLAG_REGISTERED_ELLIOT               (TRAINER_REGISTERED_FLAGS_START + REMATCH_ELLIOT)
#define FLAG_REGISTERED_ISAIAH               (TRAINER_REGISTERED_FLAGS_START + REMATCH_ISAIAH)
#define FLAG_REGISTERED_MARIA                (TRAINER_REGISTERED_FLAGS_START + REMATCH_MARIA)
#define FLAG_REGISTERED_ABIGAIL              (TRAINER_REGISTERED_FLAGS_START + REMATCH_ABIGAIL)
#define FLAG_REGISTERED_DYLAN                (TRAINER_REGISTERED_FLAGS_START + REMATCH_DYLAN)
#define FLAG_REGISTERED_KATELYN              (TRAINER_REGISTERED_FLAGS_START + REMATCH_KATELYN)
#define FLAG_REGISTERED_BENJAMIN             (TRAINER_REGISTERED_FLAGS_START + REMATCH_BENJAMIN)
#define FLAG_REGISTERED_PABLO                (TRAINER_REGISTERED_FLAGS_START + REMATCH_PABLO)
#define FLAG_REGISTERED_NICOLAS              (TRAINER_REGISTERED_FLAGS_START + REMATCH_NICOLAS)
#define FLAG_REGISTERED_ROBERT               (TRAINER_REGISTERED_FLAGS_START + REMATCH_ROBERT)
#define FLAG_REGISTERED_LAO                  (TRAINER_REGISTERED_FLAGS_START + REMATCH_LAO)
#define FLAG_REGISTERED_CYNDY                (TRAINER_REGISTERED_FLAGS_START + REMATCH_CYNDY)
#define FLAG_REGISTERED_MADELINE             (TRAINER_REGISTERED_FLAGS_START + REMATCH_MADELINE)
#define FLAG_REGISTERED_JENNY                (TRAINER_REGISTERED_FLAGS_START + REMATCH_JENNY)
#define FLAG_REGISTERED_DIANA                (TRAINER_REGISTERED_FLAGS_START + REMATCH_DIANA)
#define FLAG_REGISTERED_AMY_AND_LIV          (TRAINER_REGISTERED_FLAGS_START + REMATCH_AMY_AND_LIV)
#define FLAG_REGISTERED_ERNEST               (TRAINER_REGISTERED_FLAGS_START + REMATCH_ERNEST)
#define FLAG_REGISTERED_CORY                 (TRAINER_REGISTERED_FLAGS_START + REMATCH_CORY)
#define FLAG_REGISTERED_EDWIN                (TRAINER_REGISTERED_FLAGS_START + REMATCH_EDWIN)
#define FLAG_REGISTERED_LYDIA                (TRAINER_REGISTERED_FLAGS_START + REMATCH_LYDIA)
#define FLAG_REGISTERED_ISAAC                (TRAINER_REGISTERED_FLAGS_START + REMATCH_ISAAC)
#define FLAG_REGISTERED_GABRIELLE            (TRAINER_REGISTERED_FLAGS_START + REMATCH_GABRIELLE)
#define FLAG_REGISTERED_CATHERINE            (TRAINER_REGISTERED_FLAGS_START + REMATCH_CATHERINE)
#define FLAG_REGISTERED_JACKSON              (TRAINER_REGISTERED_FLAGS_START + REMATCH_JACKSON)
#define FLAG_REGISTERED_HALEY                (TRAINER_REGISTERED_FLAGS_START + REMATCH_HALEY)
#define FLAG_REGISTERED_JAMES                (TRAINER_REGISTERED_FLAGS_START + REMATCH_JAMES)
#define FLAG_REGISTERED_TRENT                (TRAINER_REGISTERED_FLAGS_START + REMATCH_TRENT)
#define FLAG_REGISTERED_SAWYER               (TRAINER_REGISTERED_FLAGS_START + REMATCH_SAWYER)
#define FLAG_REGISTERED_KIRA_AND_DAN         (TRAINER_REGISTERED_FLAGS_START + REMATCH_KIRA_AND_DAN)
#define FLAG_REGISTERED_WALLY                (TRAINER_REGISTERED_FLAGS_START + REMATCH_WALLY_VR)
#define FLAG_REGISTERED_ROXANNE              (TRAINER_REGISTERED_FLAGS_START + REMATCH_ROXANNE)
#define FLAG_REGISTERED_BRAWLY               (TRAINER_REGISTERED_FLAGS_START + REMATCH_BRAWLY)
#define FLAG_REGISTERED_WATTSON              (TRAINER_REGISTERED_FLAGS_START + REMATCH_WATTSON)
#define FLAG_REGISTERED_FLANNERY             (TRAINER_REGISTERED_FLAGS_START + REMATCH_FLANNERY)
#define FLAG_REGISTERED_NORMAN               (TRAINER_REGISTERED_FLAGS_START + REMATCH_NORMAN)
#define FLAG_REGISTERED_WINONA               (TRAINER_REGISTERED_FLAGS_START + REMATCH_WINONA)
#define FLAG_REGISTERED_TATE_AND_LIZA        (TRAINER_REGISTERED_FLAGS_START + REMATCH_TATE_AND_LIZA)
#define FLAG_REGISTERED_JUAN                 (TRAINER_REGISTERED_FLAGS_START + REMATCH_JUAN)
#define FLAG_REGISTERED_SIDNEY               (TRAINER_REGISTERED_FLAGS_START + REMATCH_SIDNEY)
#define FLAG_REGISTERED_PHOEBE               (TRAINER_REGISTERED_FLAGS_START + REMATCH_PHOEBE)
#define FLAG_REGISTERED_GLACIA               (TRAINER_REGISTERED_FLAGS_START + REMATCH_GLACIA)
#define FLAG_REGISTERED_DRAKE                (TRAINER_REGISTERED_FLAGS_START + REMATCH_DRAKE)
#define FLAG_REGISTERED_WALLACE              (TRAINER_REGISTERED_FLAGS_START + REMATCH_WALLACE)

#define FLAG_UNUSED_0x1AA                    0x1AA // Unused Flag
#define FLAG_UNUSED_0x1AB                    0x1AB // Unused Flag

#define FLAG_UNUSED_0x1AC                    0x1AC // Unused Flag
#define FLAG_BATTLED_DEOXYS                  0x1AD
#define FLAG_SHOWN_EON_TICKET                0x1AE
#define FLAG_SHOWN_AURORA_TICKET             0x1AF
#define FLAG_SHOWN_OLD_SEA_MAP               0x1B0
#define FLAG_UNUSED_0x1B1                    0x1B1 // Unused Flag
#define FLAG_UNUSED_0x1B2                    0x1B2 // Unused Flag
#define FLAG_UNUSED_0x1B3                    0x1B3 // Unused Flag
#define FLAG_UNUSED_0x1B4                    0x1B4 // Unused Flag
#define FLAG_UNUSED_0x1B5                    0x1B5 // Unused Flag
#define FLAG_UNUSED_0x1B6                    0x1B6 // Unused Flag
#define FLAG_UNUSED_0x1B7                    0x1B7 // Unused Flag
#define FLAG_UNUSED_0x1B8                    0x1B8 // Unused Flag
#define FLAG_UNUSED_0x1B9                    0x1B9 // Unused Flag
#define FLAG_UNUSED_0x1BA                    0x1BA // Unused Flag
#define FLAG_UNUSED_0x1BB                    0x1BB // Unused Flag
#define FLAG_UNUSED_0x1BC                    0x1BC // Unused Flag
#define FLAG_UNUSED_0x1BD                    0x1BD // Unused Flag
#define FLAG_DEFEATED_KYOGRE                 0x1BE
#define FLAG_DEFEATED_GROUDON                0x1BF
#define FLAG_UNUSED_0x1C0                    0x1C0 // Unused Flag
#define FLAG_UNUSED_0x1C1                    0x1C1 // Unused Flag
#define FLAG_UNUSED_0x1C2                    0x1C2 // Unused Flag
#define FLAG_UNUSED_0x1C3                    0x1C3 // Unused Flag
#define FLAG_UNUSED_0x1C4                      0x1C4 // Unused Flag
#define FLAG_UNUSED_0x1C5                      0x1C5 // Unused Flag
#define FLAG_UNUSED_0x1C6                    0x1C6 // Unused Flag
#define FLAG_UNUSED_0x1C7                    0x1C7 // Unused Flag
#define FLAG_UNUSED_0x1C8                    0x1C8 // Unused Flag
#define FLAG_UNUSED_0x1C9                    0x1C9 // Unused Flag
#define FLAG_CAUGHT_MEW                      0x1CA
#define FLAG_UNUSED_0x1CB                          0x1CB // Unused Flag
#define FLAG_UNUSED_0x1CC                    0x1CC // Unused Flag
#define FLAG_UNUSED_0x1CD                    0x1CD // Unused Flag
#define FLAG_UNUSED_0x1CE                    0x1CE // Unused Flag
#define FLAG_UNUSED_0x1CF                    0x1CF // Unused Flag
#define FLAG_MET_SCOTT_ON_SS_TIDAL           0x1D0
#define FLAG_UNUSED_0x1D1                    0x1D1 // Unused Flag
#define FLAG_UNUSED_0x1D2                    0x1D2 // Unused Flag
#define FLAG_ENABLE_ROXANNE_MATCH_CALL       0x1D3
#define FLAG_ENABLE_BRAWLY_MATCH_CALL        0x1D4
#define FLAG_ENABLE_WATTSON_MATCH_CALL       0x1D5
#define FLAG_ENABLE_FLANNERY_MATCH_CALL      0x1D6
#define FLAG_ENABLE_WINONA_MATCH_CALL        0x1D7
#define FLAG_ENABLE_TATE_AND_LIZA_MATCH_CALL 0x1D8
#define FLAG_ENABLE_JUAN_MATCH_CALL          0x1D9

#define FLAG_UNUSED_0x1DA                    0x1DA // Unused Flag

#define FLAG_SHOWN_MYSTIC_TICKET             0x1DB
#define FLAG_UNUSED_0x1DC                    0x1DC // Unused Flag
#define FLAG_UNUSED_0x1DD                    0x1DD // Unused Flag

#define FLAG_UNUSED_0x1DE                    0x1DE // Unused Flag
#define FLAG_UNUSED_0x1DF                    0x1DF // Unused Flag
#define FLAG_UNUSED_0x1E0                    0x1E0 // Unused Flag
#define FLAG_UNUSED_0x1E1                    0x1E1 // Unused Flag
#define FLAG_UNUSED_0x1E2                    0x1E2 // Unused Flag
#define FLAG_UNUSED_0x1E3                    0x1E3 // Unused Flag

// Mystery Gift Flags (Unknown)
#define FLAG_MYSTERY_GIFT_DONE               0x1E4
#define FLAG_MYSTERY_GIFT_1                  0x1E5
#define FLAG_MYSTERY_GIFT_2                  0x1E6
#define FLAG_MYSTERY_GIFT_3                  0x1E7
#define FLAG_MYSTERY_GIFT_4                  0x1E8
#define FLAG_MYSTERY_GIFT_5                  0x1E9
#define FLAG_MYSTERY_GIFT_6                  0x1EA
#define FLAG_MYSTERY_GIFT_7                  0x1EB
#define FLAG_MYSTERY_GIFT_8                  0x1EC
#define FLAG_MYSTERY_GIFT_9                  0x1ED
#define FLAG_MYSTERY_GIFT_10                 0x1EE
#define FLAG_MYSTERY_GIFT_11                 0x1EF
#define FLAG_MYSTERY_GIFT_12                 0x1F0
#define FLAG_MYSTERY_GIFT_13                 0x1F1
#define FLAG_MYSTERY_GIFT_14                 0x1F2
#define FLAG_MYSTERY_GIFT_15                 0x1F3

// Hidden Items
#define FLAG_HIDDEN_ITEMS_START                                                         0x1F4
#define FLAG_UNUSED_0x1F4                                    (FLAG_HIDDEN_ITEMS_START + 0x00) // Unused Flag
#define FLAG_HIDDEN_ITEM_TRICK_HOUSE_NUGGET                  (FLAG_HIDDEN_ITEMS_START + 0x01)
#define FLAG_UNUSED_0x1F6                                    (FLAG_HIDDEN_ITEMS_START + 0x02) // Unused Flag
#define FLAG_UNUSED_0x1F7                                    (FLAG_HIDDEN_ITEMS_START + 0x03) // Unused Flag
#define FLAG_UNUSED_0x1F8                                    (FLAG_HIDDEN_ITEMS_START + 0x04) // Unused Flag
#define FLAG_UNUSED_0x1F9                                    (FLAG_HIDDEN_ITEMS_START + 0x05) // Unused Flag
#define FLAG_UNUSED_0x1FA                                    (FLAG_HIDDEN_ITEMS_START + 0x06) // Unused Flag
#define FLAG_UNUSED_0x1FB                                    (FLAG_HIDDEN_ITEMS_START + 0x07) // Unused Flag
#define FLAG_UNUSED_0x1FC                                    (FLAG_HIDDEN_ITEMS_START + 0x08) // Unused Flag
#define FLAG_UNUSED_0x1FD                                    (FLAG_HIDDEN_ITEMS_START + 0x09) // Unused Flag
#define FLAG_UNUSED_0x1FE                                    (FLAG_HIDDEN_ITEMS_START + 0x0A) // Unused Flag
#define FLAG_UNUSED_0x1FF                                    (FLAG_HIDDEN_ITEMS_START + 0x0B) // Unused Flag
#define FLAG_UNUSED_0x200                                    (FLAG_HIDDEN_ITEMS_START + 0x0C) // Unused Flag
#define FLAG_UNUSED_0x201                                    (FLAG_HIDDEN_ITEMS_START + 0x0D) // Unused Flag
#define FLAG_UNUSED_0x202                                    (FLAG_HIDDEN_ITEMS_START + 0x0E) // Unused Flag
#define FLAG_UNUSED_0x203                                    (FLAG_HIDDEN_ITEMS_START + 0x0F) // Unused Flag
#define FLAG_UNUSED_0x204                                    (FLAG_HIDDEN_ITEMS_START + 0x10) // Unused Flag
#define FLAG_UNUSED_0x205                                    (FLAG_HIDDEN_ITEMS_START + 0x11) // Unused Flag
#define FLAG_UNUSED_0x206                                    (FLAG_HIDDEN_ITEMS_START + 0x12) // Unused Flag
#define FLAG_UNUSED_0x207                                    (FLAG_HIDDEN_ITEMS_START + 0x13) // Unused Flag
#define FLAG_UNUSED_0x208                                    (FLAG_HIDDEN_ITEMS_START + 0x14) // Unused Flag
#define FLAG_UNUSED_0x209                                    (FLAG_HIDDEN_ITEMS_START + 0x15) // Unused Flag
#define FLAG_UNUSED_0x20A                                    (FLAG_HIDDEN_ITEMS_START + 0x16) // Unused Flag
#define FLAG_UNUSED_0x20B                                    (FLAG_HIDDEN_ITEMS_START + 0x17) // Unused Flag
#define FLAG_UNUSED_0x20C                                    (FLAG_HIDDEN_ITEMS_START + 0x18) // Unused Flag
#define FLAG_UNUSED_0x20D                                    (FLAG_HIDDEN_ITEMS_START + 0x19) // Unused Flag
#define FLAG_UNUSED_0x20E                                    (FLAG_HIDDEN_ITEMS_START + 0x1A) // Unused Flag
#define FLAG_UNUSED_0x20F                                    (FLAG_HIDDEN_ITEMS_START + 0x1B) // Unused Flag
#define FLAG_UNUSED_0x210                                    (FLAG_HIDDEN_ITEMS_START + 0x1C) // Unused Flag
#define FLAG_UNUSED_0x211                                    (FLAG_HIDDEN_ITEMS_START + 0x1D) // Unused Flag
#define FLAG_UNUSED_0x212                                    (FLAG_HIDDEN_ITEMS_START + 0x1E) // Unused Flag
#define FLAG_HIDDEN_ITEM_ABANDONED_SHIP_RM_1_KEY             (FLAG_HIDDEN_ITEMS_START + 0x1F)
#define FLAG_HIDDEN_ITEM_ABANDONED_SHIP_RM_2_KEY             (FLAG_HIDDEN_ITEMS_START + 0x20)
#define FLAG_HIDDEN_ITEM_ABANDONED_SHIP_RM_4_KEY             (FLAG_HIDDEN_ITEMS_START + 0x21)
#define FLAG_HIDDEN_ITEM_ABANDONED_SHIP_RM_6_KEY             (FLAG_HIDDEN_ITEMS_START + 0x22)
#define FLAG_UNUSED_0x217                                    (FLAG_HIDDEN_ITEMS_START + 0x23) // Unused Flag
#define FLAG_UNUSED_0x218                                    (FLAG_HIDDEN_ITEMS_START + 0x24) // Unused Flag
#define FLAG_UNUSED_0x219                                    (FLAG_HIDDEN_ITEMS_START + 0x25) // Unused Flag
#define FLAG_UNUSED_0x21A                                    (FLAG_HIDDEN_ITEMS_START + 0x26) // Unused Flag
#define FLAG_UNUSED_0x21B                                    (FLAG_HIDDEN_ITEMS_START + 0x27) // Unused Flag
#define FLAG_UNUSED_0x21C                                    (FLAG_HIDDEN_ITEMS_START + 0x28) // Unused Flag
#define FLAG_UNUSED_0x21D                                    (FLAG_HIDDEN_ITEMS_START + 0x29) // Unused Flag
#define FLAG_UNUSED_0x21E                                    (FLAG_HIDDEN_ITEMS_START + 0x2A) // Unused Flag
#define FLAG_UNUSED_0x21F                                    (FLAG_HIDDEN_ITEMS_START + 0x2B) // Unused Flag
#define FLAG_UNUSED_0x220                                    (FLAG_HIDDEN_ITEMS_START + 0x2C) // Unused Flag
#define FLAG_UNUSED_0x221                                    (FLAG_HIDDEN_ITEMS_START + 0x2D) // Unused Flag
#define FLAG_UNUSED_0x222                                    (FLAG_HIDDEN_ITEMS_START + 0x2E) // Unused Flag
#define FLAG_UNUSED_0x223                                    (FLAG_HIDDEN_ITEMS_START + 0x2F) // Unused Flag
#define FLAG_UNUSED_0x224                                    (FLAG_HIDDEN_ITEMS_START + 0x30) // Unused Flag
#define FLAG_UNUSED_0x225                                    (FLAG_HIDDEN_ITEMS_START + 0x31) // Unused Flag
#define FLAG_UNUSED_0x226                                    (FLAG_HIDDEN_ITEMS_START + 0x32) // Unused Flag
#define FLAG_UNUSED_0x227                                    (FLAG_HIDDEN_ITEMS_START + 0x33) // Unused Flag
#define FLAG_UNUSED_0x228                                    (FLAG_HIDDEN_ITEMS_START + 0x34) // Unused Flag
#define FLAG_UNUSED_0x229                                    (FLAG_HIDDEN_ITEMS_START + 0x35) // Unused Flag
#define FLAG_UNUSED_0x22A                                    (FLAG_HIDDEN_ITEMS_START + 0x36) // Unused Flag
#define FLAG_UNUSED_0x22B                                    (FLAG_HIDDEN_ITEMS_START + 0x37) // Unused Flag
#define FLAG_UNUSED_0x22C                                    (FLAG_HIDDEN_ITEMS_START + 0x38) // Unused Flag
#define FLAG_UNUSED_0x22D                                    (FLAG_HIDDEN_ITEMS_START + 0x39) // Unused Flag
#define FLAG_UNUSED_0x22E                                    (FLAG_HIDDEN_ITEMS_START + 0x3A) // Unused Flag
#define FLAG_UNUSED_0x22F                                    (FLAG_HIDDEN_ITEMS_START + 0x3B) // Unused Flag
#define FLAG_UNUSED_0x230                                    (FLAG_HIDDEN_ITEMS_START + 0x3C) // Unused Flag
#define FLAG_UNUSED_0x231                                    (FLAG_HIDDEN_ITEMS_START + 0x3D) // Unused Flag
#define FLAG_UNUSED_0x232                                    (FLAG_HIDDEN_ITEMS_START + 0x3E) // Unused Flag
#define FLAG_UNUSED_0x233                                    (FLAG_HIDDEN_ITEMS_START + 0x3F) // Unused Flag
#define FLAG_UNUSED_0x234                                    (FLAG_HIDDEN_ITEMS_START + 0x40) // Unused Flag
#define FLAG_UNUSED_0x235                                    (FLAG_HIDDEN_ITEMS_START + 0x41) // Unused Flag
#define FLAG_UNUSED_0x236                                    (FLAG_HIDDEN_ITEMS_START + 0x42) // Unused Flag
#define FLAG_UNUSED_0x237                                    (FLAG_HIDDEN_ITEMS_START + 0x43) // Unused Flag
#define FLAG_UNUSED_0x238                                    (FLAG_HIDDEN_ITEMS_START + 0x44) // Unused Flag
#define FLAG_UNUSED_0x239                                    (FLAG_HIDDEN_ITEMS_START + 0x45) // Unused Flag
#define FLAG_UNUSED_0x23A                                    (FLAG_HIDDEN_ITEMS_START + 0x46) // Unused Flag
#define FLAG_UNUSED_0x23B                                    (FLAG_HIDDEN_ITEMS_START + 0x47) // Unused Flag
#define FLAG_UNUSED_0x23C                                    (FLAG_HIDDEN_ITEMS_START + 0x48) // Unused Flag
#define FLAG_UNUSED_0x23D                                    (FLAG_HIDDEN_ITEMS_START + 0x49) // Unused Flag
#define FLAG_UNUSED_0x23E                                    (FLAG_HIDDEN_ITEMS_START + 0x4A) // Unused Flag
#define FLAG_UNUSED_0x23F                                    (FLAG_HIDDEN_ITEMS_START + 0x4B) // Unused Flag
#define FLAG_UNUSED_0x240                                    (FLAG_HIDDEN_ITEMS_START + 0x4C) // Unused Flag
#define FLAG_UNUSED_0x241                                    (FLAG_HIDDEN_ITEMS_START + 0x4D) // Unused Flag
#define FLAG_UNUSED_0x242                                    (FLAG_HIDDEN_ITEMS_START + 0x4E) // Unused Flag
#define FLAG_UNUSED_0x243                                    (FLAG_HIDDEN_ITEMS_START + 0x4F) // Unused Flag
#define FLAG_UNUSED_0x244                                    (FLAG_HIDDEN_ITEMS_START + 0x50) // Unused Flag
#define FLAG_UNUSED_0x245                                    (FLAG_HIDDEN_ITEMS_START + 0x51) // Unused Flag
#define FLAG_UNUSED_0x246                                    (FLAG_HIDDEN_ITEMS_START + 0x52) // Unused Flag
#define FLAG_UNUSED_0x247                                    (FLAG_HIDDEN_ITEMS_START + 0x53) // Unused Flag
#define FLAG_UNUSED_0x248                                    (FLAG_HIDDEN_ITEMS_START + 0x54) // Unused Flag
#define FLAG_UNUSED_0x249                                    (FLAG_HIDDEN_ITEMS_START + 0x55) // Unused Flag
#define FLAG_UNUSED_0x24A                                    (FLAG_HIDDEN_ITEMS_START + 0x56) // Unused Flag
#define FLAG_UNUSED_0x24B                                    (FLAG_HIDDEN_ITEMS_START + 0x57) // Unused Flag
#define FLAG_UNUSED_0x24C                                    (FLAG_HIDDEN_ITEMS_START + 0x58) // Unused Flag
#define FLAG_UNUSED_0x24D                                    (FLAG_HIDDEN_ITEMS_START + 0x59) // Unused Flag
#define FLAG_UNUSED_0x24E                                    (FLAG_HIDDEN_ITEMS_START + 0x5A) // Unused Flag
#define FLAG_UNUSED_0x24F                                    (FLAG_HIDDEN_ITEMS_START + 0x5B) // Unused Flag
#define FLAG_UNUSED_0x250                                    (FLAG_HIDDEN_ITEMS_START + 0x5C) // Unused Flag
#define FLAG_UNUSED_0x251                                    (FLAG_HIDDEN_ITEMS_START + 0x5D) // Unused Flag
#define FLAG_UNUSED_0x252                                    (FLAG_HIDDEN_ITEMS_START + 0x5E) // Unused Flag
#define FLAG_UNUSED_0x253                                    (FLAG_HIDDEN_ITEMS_START + 0x5F) // Unused Flag
#define FLAG_HIDDEN_ITEM_ROUTE_116_BLACK_GLASSES             (FLAG_HIDDEN_ITEMS_START + 0x60)
#define FLAG_UNUSED_0x255                                    (FLAG_HIDDEN_ITEMS_START + 0x61) // Unused Flag
#define FLAG_UNUSED_0x256                                    (FLAG_HIDDEN_ITEMS_START + 0x62) // Unused Flag
#define FLAG_UNUSED_0x257                                    (FLAG_HIDDEN_ITEMS_START + 0x63) // Unused Flag
#define FLAG_UNUSED_0x258                                    (FLAG_HIDDEN_ITEMS_START + 0x64) // Unused Flag
#define FLAG_UNUSED_0x259                                    (FLAG_HIDDEN_ITEMS_START + 0x65) // Unused Flag
#define FLAG_UNUSED_0x25A                                    (FLAG_HIDDEN_ITEMS_START + 0x66) // Unused Flag
#define FLAG_UNUSED_0x25B                                    (FLAG_HIDDEN_ITEMS_START + 0x67) // Unused Flag
#define FLAG_UNUSED_0x25C                                    (FLAG_HIDDEN_ITEMS_START + 0x68) // Unused Flag
#define FLAG_UNUSED_0x25D                                    (FLAG_HIDDEN_ITEMS_START + 0x69) // Unused Flag
#define FLAG_UNUSED_0x25E                                    (FLAG_HIDDEN_ITEMS_START + 0x6A) // Unused Flag
#define FLAG_UNUSED_0x25F                                    (FLAG_HIDDEN_ITEMS_START + 0x6B) // Unused Flag
#define FLAG_UNUSED_0x260                                    (FLAG_HIDDEN_ITEMS_START + 0x6C) // Unused Flag
#define FLAG_UNUSED_0x261                                    (FLAG_HIDDEN_ITEMS_START + 0x6D) // Unused Flag
#define FLAG_UNUSED_0x262                                    (FLAG_HIDDEN_ITEMS_START + 0x6E) // Unused Flag
#define FLAG_UNUSED_0x263                                    (FLAG_HIDDEN_ITEMS_START + 0x6F) // Unused Flag

#define FLAG_UNUSED_0x264  0x264 // Unused Flag
#define FLAG_UNUSED_0x265  0x265 // Unused Flag
#define FLAG_UNUSED_0x266  0x266 // Unused Flag
#define FLAG_UNUSED_0x267  0x267 // Unused Flag
#define FLAG_UNUSED_0x268  0x268 // Unused Flag
#define FLAG_UNUSED_0x269  0x269 // Unused Flag
#define FLAG_UNUSED_0x26A  0x26A // Unused Flag
#define FLAG_UNUSED_0x26B  0x26B // Unused Flag
#define FLAG_UNUSED_0x26C  0x26C // Unused Flag
#define FLAG_UNUSED_0x26D  0x26D // Unused Flag
#define FLAG_UNUSED_0x26E  0x26E // Unused Flag
#define FLAG_UNUSED_0x26F  0x26F // Unused Flag
#define FLAG_UNUSED_0x270  0x270 // Unused Flag
#define FLAG_UNUSED_0x271  0x271 // Unused Flag
#define FLAG_UNUSED_0x272  0x272 // Unused Flag
#define FLAG_UNUSED_0x273  0x273 // Unused Flag
#define FLAG_UNUSED_0x274  0x274 // Unused Flag
#define FLAG_UNUSED_0x275  0x275 // Unused Flag
#define FLAG_UNUSED_0x276  0x276 // Unused Flag
#define FLAG_UNUSED_0x277  0x277 // Unused Flag
#define FLAG_UNUSED_0x278  0x278 // Unused Flag
#define FLAG_UNUSED_0x279  0x279 // Unused Flag
#define FLAG_UNUSED_0x27A  0x27A // Unused Flag
#define FLAG_UNUSED_0x27B  0x27B // Unused Flag
#define FLAG_UNUSED_0x27C  0x27C // Unused Flag
#define FLAG_UNUSED_0x27D  0x27D // Unused Flag
#define FLAG_UNUSED_0x27E  0x27E // Unused Flag
#define FLAG_UNUSED_0x27F  0x27F // Unused Flag
#define FLAG_UNUSED_0x280  0x280 // Unused Flag
#define FLAG_UNUSED_0x281  0x281 // Unused Flag
#define FLAG_UNUSED_0x282  0x282 // Unused Flag
#define FLAG_UNUSED_0x283  0x283 // Unused Flag
#define FLAG_UNUSED_0x284  0x284 // Unused Flag
#define FLAG_UNUSED_0x285  0x285 // Unused Flag
#define FLAG_UNUSED_0x286  0x286 // Unused Flag
#define FLAG_UNUSED_0x287  0x287 // Unused Flag
#define FLAG_UNUSED_0x288  0x288 // Unused Flag
#define FLAG_UNUSED_0x289  0x289 // Unused Flag
#define FLAG_UNUSED_0x28A  0x28A // Unused Flag
#define FLAG_UNUSED_0x28B  0x28B // Unused Flag
#define FLAG_UNUSED_0x28C  0x28C // Unused Flag
#define FLAG_UNUSED_0x28D  0x28D // Unused Flag
#define FLAG_UNUSED_0x28E  0x28E // Unused Flag
#define FLAG_UNUSED_0x28F  0x28F // Unused Flag
#define FLAG_UNUSED_0x290  0x290 // Unused Flag
#define FLAG_UNUSED_0x291  0x291 // Unused Flag
#define FLAG_UNUSED_0x292  0x292 // Unused Flag
#define FLAG_UNUSED_0x293  0x293 // Unused Flag
#define FLAG_UNUSED_0x294  0x294 // Unused Flag
#define FLAG_UNUSED_0x295  0x295 // Unused Flag
#define FLAG_UNUSED_0x296  0x296 // Unused Flag
#define FLAG_UNUSED_0x297  0x297 // Unused Flag
#define FLAG_UNUSED_0x298  0x298 // Unused Flag
#define FLAG_UNUSED_0x299  0x299 // Unused Flag
#define FLAG_UNUSED_0x29A  0x29A // Unused Flag
#define FLAG_UNUSED_0x29B  0x29B // Unused Flag
#define FLAG_UNUSED_0x29C  0x29C // Unused Flag
#define FLAG_UNUSED_0x29D  0x29D // Unused Flag
#define FLAG_UNUSED_0x29E  0x29E // Unused Flag
#define FLAG_UNUSED_0x29F  0x29F // Unused Flag
#define FLAG_UNUSED_0x2A0  0x2A0 // Unused Flag
#define FLAG_UNUSED_0x2A1  0x2A1 // Unused Flag
#define FLAG_UNUSED_0x2A2  0x2A2 // Unused Flag
#define FLAG_UNUSED_0x2A3  0x2A3 // Unused Flag
#define FLAG_UNUSED_0x2A4  0x2A4 // Unused Flag
#define FLAG_UNUSED_0x2A5  0x2A5 // Unused Flag
#define FLAG_UNUSED_0x2A6  0x2A6 // Unused Flag
#define FLAG_UNUSED_0x2A7  0x2A7 // Unused Flag
#define FLAG_UNUSED_0x2A8  0x2A8 // Unused Flag
#define FLAG_UNUSED_0x2A9  0x2A9 // Unused Flag
#define FLAG_UNUSED_0x2AA  0x2AA // Unused Flag
#define FLAG_UNUSED_0x2AB  0x2AB // Unused Flag
#define FLAG_UNUSED_0x2AC  0x2AC // Unused Flag
#define FLAG_UNUSED_0x2AD  0x2AD // Unused Flag
#define FLAG_UNUSED_0x2AE  0x2AE // Unused Flag
#define FLAG_UNUSED_0x2AF  0x2AF // Unused Flag
#define FLAG_UNUSED_0x2B0  0x2B0 // Unused Flag
#define FLAG_UNUSED_0x2B1  0x2B1 // Unused Flag
#define FLAG_UNUSED_0x2B2  0x2B2 // Unused Flag
#define FLAG_UNUSED_0x2B3  0x2B3 // Unused Flag
#define FLAG_UNUSED_0x2B4  0x2B4 // Unused Flag
#define FLAG_UNUSED_0x2B5  0x2B5 // Unused Flag
#define FLAG_UNUSED_0x2B6  0x2B6 // Unused Flag
#define FLAG_UNUSED_0x2B7  0x2B7 // Unused Flag
#define FLAG_UNUSED_0x2B8  0x2B8 // Unused Flag
#define FLAG_UNUSED_0x2B9  0x2B9 // Unused Flag
#define FLAG_UNUSED_0x2BA  0x2BA // Unused Flag
#define FLAG_UNUSED_0x2BB  0x2BB // Unused Flag

// Event Flags
#define FLAG_UNUSED_0x2BC                                           0x2BC // Unused Flag
#define FLAG_UNUSED_0x2BD                                           0x2BD // Unused Flag
#define FLAG_HIDE_POKEMON_CENTER_2F_MYSTERY_GIFT_MAN                0x2BE
#define FLAG_HIDE_UNION_ROOM_PLAYER_1                               0x2BF
#define FLAG_HIDE_UNION_ROOM_PLAYER_2                               0x2C0
#define FLAG_HIDE_UNION_ROOM_PLAYER_3                               0x2C1
#define FLAG_HIDE_UNION_ROOM_PLAYER_4                               0x2C2
#define FLAG_HIDE_UNION_ROOM_PLAYER_5                               0x2C3
#define FLAG_HIDE_UNION_ROOM_PLAYER_6                               0x2C4
#define FLAG_HIDE_UNION_ROOM_PLAYER_7                               0x2C5
#define FLAG_HIDE_UNION_ROOM_PLAYER_8                               0x2C6
#define FLAG_UNUSED_0x2C7                                           0x2C7 // Unused Flag
#define FLAG_UNUSED_0x2C8                                           0x2C8 // Unused Flag
#define FLAG_UNUSED_0x2C9                                           0x2C9 // Unused Flag
#define FLAG_UNUSED_0x2CA                                           0x2CA // Unused Flag
#define FLAG_UNUSED_0x2CB                                           0x2CB // Unused Flag
#define FLAG_UNUSED_0x2CC                                           0x2CC // Unused Flag
#define FLAG_UNUSED_0x2CD                                           0x2CD // Unused Flag
#define FLAG_HIDE_MEW                                               0x2CE
#define FLAG_UNUSED_0x2CF                                           0x2CF // Unused Flag
#define FLAG_UNUSED_0x2D0                                           0x2D0 // Unused Flag
#define FLAG_UNUSED_0x2D1                                           0x2D1 // Unused Flag
#define FLAG_UNUSED_0x2D2                                           0x2D2 // Unused Flag
#define FLAG_UNUSED_0x2D3                                           0x2D3 // Unused Flag
#define FLAG_UNUSED_0x2D4                                           0x2D4 // Unused Flag
#define FLAG_UNUSED_0x2D5                                           0x2D5 // Unused Flag
#define FLAG_UNUSED_0x2D6                                           0x2D6 // Unused Flag
#define FLAG_UNUSED_0x2D7                                           0x2D7 // Unused Flag
#define FLAG_UNUSED_0x2D8                                           0x2D8 // Unused Flag

#define FLAG_UNUSED_0x2D9                                           0x2D9 // Unused Flag

#define FLAG_HIDE_LILYCOVE_FAN_CLUB_INTERVIEWER                     0x2DA
#define FLAG_UNUSED_0x2DB                                           0x2DB // Unused Flag
#define FLAG_UNUSED_0x2DC                                           0x2DC // Unused Flag
#define FLAG_UNUSED_0x2DD                                           0x2DD // Unused Flag
#define FLAG_UNUSED_0x2DE                                           0x2DE // Unused Flag
#define FLAG_UNUSED_0x2DF                                           0x2DF // Unused Flag
#define FLAG_UNUSED_0x2E0                                           0x2E0 // Unused Flag
#define FLAG_UNUSED_0x2E1                                           0x2E1 // Unused Flag
#define FLAG_HIDE_ROUTE_104_MR_BRINEY                               0x2E2
#define FLAG_HIDE_BRINEYS_HOUSE_MR_BRINEY                           0x2E3
#define FLAG_HIDE_MR_BRINEY_DEWFORD_TOWN                            0x2E4
#define FLAG_HIDE_ROUTE_109_MR_BRINEY                               0x2E5
#define FLAG_HIDE_ROUTE_104_MR_BRINEY_BOAT                          0x2E6
#define FLAG_HIDE_MR_BRINEY_BOAT_DEWFORD_TOWN                       0x2E7
#define FLAG_HIDE_ROUTE_109_MR_BRINEY_BOAT                          0x2E8
#define FLAG_UNUSED_0x2E9                                           0x2E9 // Unused Flag
#define FLAG_UNUSED_0x2EA                                           0x2EA // Unused Flag
#define FLAG_UNUSED_0x2EB                                           0x2EB // Unused Flag
#define FLAG_UNUSED_0x2EC                                           0x2EC // Unused Flag
#define FLAG_UNUSED_0x2ED                                           0x2ED // Unused Flag
#define FLAG_UNUSED_0x2EE                                           0x2EE // Unused Flag
#define FLAG_UNUSED_0x2EF                                           0x2EF // Unused Flag
#define FLAG_UNUSED_0x2F0                                           0x2F0 // Unused Flag
#define FLAG_UNUSED_0x2F1                                           0x2F1 // Unused Flag
#define FLAG_UNUSED_0x2F2                                           0x2F2 // Unused Flag
#define FLAG_UNUSED_0x2F3                                           0x2F3 // Unused Flag
#define FLAG_UNUSED_0x2F4                                           0x2F4 // Unused Flag
#define FLAG_UNUSED_0x2F5                                           0x2F5 // Unused Flag
#define FLAG_UNUSED_0x2F6                                           0x2F6 // Unused Flag
#define FLAG_UNUSED_0x2F7                                           0x2F7 // Unused Flag
#define FLAG_UNUSED_0x2F8                                           0x2F8 // Unused Flag
#define FLAG_UNUSED_0x2F9                                           0x2F9 // Unused Flag
#define FLAG_UNUSED_0x2FA                                           0x2FA // Unused Flag
#define FLAG_UNUSED_0x2FB                                           0x2FB // Unused Flag
#define FLAG_UNUSED_0x2FC                                           0x2FC // Unused Flag
#define FLAG_UNUSED_0x2FD                                           0x2FD // Unused Flag
#define FLAG_UNUSED_0x2FE                                           0x2FE // Unused Flag
#define FLAG_UNUSED_0x2FF                                           0x2FF // Unused Flag
#define FLAG_UNUSED_0x300                                           0x300 // Unused Flag
#define FLAG_UNUSED_0x301                                           0x301 // Unused Flag
#define FLAG_UNUSED_0x302                                           0x302 // Unused Flag
#define FLAG_UNUSED_0x303                                           0x303 // Unused Flag
#define FLAG_UNUSED_0x304                                           0x304 // Unused Flag
#define FLAG_UNUSED_0x305                                           0x305 // Unused Flag
#define FLAG_UNUSED_0x306                                           0x306 // Unused Flag
#define FLAG_UNUSED_0x307                                           0x307 // Unused Flag
#define FLAG_UNUSED_0x308                                           0x308 // Unused Flag
#define FLAG_UNUSED_0x309                                           0x309 // Unused Flag
#define FLAG_UNUSED_0x30A                                           0x30A // Unused Flag
#define FLAG_UNUSED_0x30B                                           0x30B // Unused Flag
#define FLAG_UNUSED_0x30C                                           0x30C // Unused Flag
#define FLAG_HIDE_PETALBURG_GYM_GREETER                             0x30D
#define FLAG_UNUSED_0x30E                                           0x30E // Unused Flag
#define FLAG_UNUSED_0x30F                                           0x30F // Unused Flag
#define FLAG_UNUSED_0x310                                           0x310 // Unused Flag
#define FLAG_UNUSED_0x311                                           0x311 // Unused Flag
#define FLAG_UNUSED_0x312                                           0x312 // Unused Flag
#define FLAG_UNUSED_0x313                                           0x313 // Unused Flag
#define FLAG_UNUSED_0x314                                           0x314 // Unused Flag
#define FLAG_HIDE_FANCLUB_OLD_LADY                                  0x315
#define FLAG_HIDE_FANCLUB_BOY                                       0x316
#define FLAG_HIDE_FANCLUB_LITTLE_BOY                                0x317
#define FLAG_HIDE_FANCLUB_LADY                                      0x318
#define FLAG_UNUSED_0x319                                           0x319 // Unused Flag
#define FLAG_UNUSED_0x31A                                           0x31A // Unused Flag
#define FLAG_UNUSED_0x31B                                           0x31B // Unused Flag
#define FLAG_UNUSED_0x31C                                           0x31C // Unused Flag
#define FLAG_UNUSED_0x31D                                           0x31D // Unused Flag
#define FLAG_UNUSED_0x31E                                           0x31E // Unused Flag
#define FLAG_UNUSED_0x31F                                           0x31F // Unused Flag
#define FLAG_UNUSED_0x320                                           0x320 // Unused Flag
#define FLAG_UNUSED_0x321                                           0x321 // Unused Flag
#define FLAG_UNUSED_0x322                                           0x322 // Unused Flag
#define FLAG_UNUSED_0x323                                           0x323 // Unused Flag
#define FLAG_HIDE_MAUVILLE_CITY_WALLY                               0x324
#define FLAG_UNUSED_0x325                                           0x325 // Unused Flag
#define FLAG_UNUSED_0x326                                           0x326 // Unused Flag
#define FLAG_UNUSED_0x327                                           0x327 // Unused Flag
#define FLAG_HIDE_VERDANTURF_TOWN_WANDAS_HOUSE_WANDAS_BOYFRIEND     0x328
#define FLAG_UNUSED_0x329                                           0x329 // Unused Flag
#define FLAG_UNUSED_0x32A                                           0x32A // Unused Flag
#define FLAG_UNUSED_0x32B                                           0x32B // Unused Flag
#define FLAG_UNUSED_0x32C                                           0x32C // Unused Flag
#define FLAG_UNUSED_0x32D                                           0x32D // Unused Flag
#define FLAG_UNUSED_0x32E                                           0x32E // Unused Flag
#define FLAG_UNUSED_0x32F                                           0x32F // Unused Flag
#define FLAG_UNUSED_0x330                                           0x330 // Unused Flag
#define FLAG_UNUSED_0x331                                           0x331 // Unused Flag
#define FLAG_UNUSED_0x332                                           0x332 // Unused Flag
#define FLAG_UNUSED_0x333                                           0x333 // Unused Flag
#define FLAG_UNUSED_0x334                                           0x334 // Unused Flag
#define FLAG_UNUSED_0x335                                           0x335 // Unused Flag
#define FLAG_UNUSED_0x336                                           0x336 // Unused Flag
#define FLAG_UNUSED_0x337                                           0x337 // Unused Flag
#define FLAG_UNUSED_0x338                                           0x338 // Unused Flag
#define FLAG_UNUSED_0x339                                           0x339 // Unused Flag
#define FLAG_UNUSED_0x33A                                           0x33A // Unused Flag
#define FLAG_UNUSED_0x33B                                           0x33B // Unused Flag
#define FLAG_UNUSED_0x33C                                           0x33C // Unused Flag
#define FLAG_UNUSED_0x33D                                           0x33D // Unused Flag
#define FLAG_UNUSED_0x33E                                           0x33E // Unused Flag
#define FLAG_UNUSED_0x33F                                           0x33F // Unused Flag
#define FLAG_HIDE_LILYCOVE_CONTEST_HALL_BLEND_MASTER                0x340
#define FLAG_UNUSED_0x341                                           0x341 // Unused Flag
#define FLAG_UNUSED_0x342                                           0x342 // Unused Flag
#define FLAG_UNUSED_0x343                                           0x343 // Unused Flag
#define FLAG_UNUSED_0x344                                           0x344 // Unused Flag
#define FLAG_UNUSED_0x345                                           0x345 // Unused Flag
#define FLAG_UNUSED_0x346                                           0x346 // Unused Flag
#define FLAG_UNUSED_0x347                                           0x347 // Unused Flag
#define FLAG_UNUSED_0x348                                           0x348 // Unused Flag
#define FLAG_UNUSED_0x349                                           0x349 // Unused Flag
#define FLAG_UNUSED_0x34A                                           0x34A // Unused Flag
#define FLAG_UNUSED_0x34B                                           0x34B // Unused Flag
#define FLAG_UNUSED_0x34C                                           0x34C // Unused Flag
#define FLAG_UNUSED_0x34D                                           0x34D // Unused Flag
#define FLAG_UNUSED_0x34E                                           0x34E // Unused Flag
#define FLAG_UNUSED_0x34F                                           0x34F // Unused Flag
#define FLAG_UNUSED_0x350                                           0x350 // Unused Flag
#define FLAG_UNUSED_0x351                                           0x351 // Unused Flag
#define FLAG_UNUSED_0x352                                           0x352 // Unused Flag
#define FLAG_UNUSED_0x353                                           0x353 // Unused Flag
#define FLAG_UNUSED_0x354                                           0x354 // Unused Flag
#define FLAG_UNUSED_0x355                                           0x355 // Unused Flag
#define FLAG_UNUSED_0x356                                           0x356 // Unused Flag
#define FLAG_UNUSED_0x357                                           0x357 // Unused Flag
#define FLAG_UNUSED_0x358                                           0x358 // Unused Flag
#define FLAG_UNUSED_0x359                                           0x359 // Unused Flag
#define FLAG_HIDE_VICTORY_ROAD_ENTRANCE_WALLY                       0x35A
#define FLAG_UNUSED_0x35B                                           0x35B // Unused Flag
#define FLAG_UNUSED_0x35C                                           0x35C // Unused Flag
#define FLAG_UNUSED_0x35D                                           0x35D // Unused Flag
#define FLAG_UNUSED_0x35E                                           0x35E // Unused Flag
#define FLAG_UNUSED_0x35F                                           0x35F // Unused Flag
#define FLAG_HIDE_BATTLE_TOWER_MULTI_BATTLE_PARTNER_ALT_1           0x360
#define FLAG_HIDE_BATTLE_TOWER_MULTI_BATTLE_PARTNER_ALT_2           0x361
#define FLAG_UNUSED_0x362                                           0x362 // Unused Flag
#define FLAG_UNUSED_0x363                                           0x363 // Unused Flag
#define FLAG_UNUSED_0x364                                           0x364 // Unused Flag
#define FLAG_UNUSED_0x365                                           0x365 // Unused Flag
#define FLAG_UNUSED_0x366                                           0x366 // Unused Flag
#define FLAG_UNUSED_0x367                                           0x367 // Unused Flag
#define FLAG_UNUSED_0x368                                           0x368 // Unused Flag
#define FLAG_UNUSED_0x369                                           0x369 // Unused Flag
#define FLAG_UNUSED_0x36A                                           0x36A // Unused Flag
#define FLAG_UNUSED_0x36B                                           0x36B // Unused Flag
#define FLAG_UNUSED_0x36C                                           0x36C // Unused Flag
#define FLAG_UNUSED_0x36D                                           0x36D // Unused Flag
#define FLAG_UNUSED_0x36E                                           0x36E // Unused Flag
#define FLAG_UNUSED_0x36F                                           0x36F // Unused Flag
#define FLAG_UNUSED_0x370                                           0x370 // Unused Flag
#define FLAG_HIDE_BRINEYS_HOUSE_PEEKO                               0x371
#define FLAG_UNUSED_0x372                                           0x372 // Unused Flag
#define FLAG_UNUSED_0x373                                           0x373 // Unused Flag
#define FLAG_UNUSED_0x374                                           0x374 // Unused Flag
#define FLAG_UNUSED_0x375                                           0x375 // Unused Flag
#define FLAG_UNUSED_0x376                                           0x376 // Unused Flag
#define FLAG_UNUSED_0x377                                           0x377 // Unused Flag
#define FLAG_UNUSED_0x378                                           0x378 // Unused Flag
#define FLAG_UNUSED_0x379                                           0x379 // Unused Flag
#define FLAG_UNUSED_0x37A                                           0x37A // Unused Flag
#define FLAG_UNUSED_0x37B                                           0x37B // Unused Flag
#define FLAG_UNUSED_0x37C                                           0x37C // Unused Flag
#define FLAG_UNUSED_0x37D                                           0x37D // Unused Flag
#define FLAG_UNUSED_0x37E                                           0x37E // Unused Flag
#define FLAG_UNUSED_0x37F                                           0x37F // Unused Flag
#define FLAG_UNUSED_0x380                                           0x380 // Unused Flag
#define FLAG_UNUSED_0x381                                           0x381 // Unused Flag
#define FLAG_UNUSED_0x382                                           0x382 // Unused Flag
#define FLAG_UNUSED_0x383                                           0x383 // Unused Flag
#define FLAG_UNUSED_0x384                                           0x384 // Unused Flag
#define FLAG_UNUSED_0x385                                           0x385 // Unused Flag
#define FLAG_UNUSED_0x386                                           0x386 // Unused Flag
#define FLAG_UNUSED_0x387                                           0x387 // Unused Flag
#define FLAG_UNUSED_0x388                                           0x388 // Unused Flag
#define FLAG_UNUSED_0x389                                           0x389 // Unused Flag
#define FLAG_UNUSED_0x38A                                           0x38A // Unused Flag
#define FLAG_UNUSED_0x38B                                           0x38B // Unused Flag
#define FLAG_UNUSED_0x38C                                           0x38C // Unused Flag
#define FLAG_UNUSED_0x38D                                           0x38D // Unused Flag
#define FLAG_UNUSED_0x38E                                           0x38E // Unused Flag
#define FLAG_UNUSED_0x38F                                           0x38F // Unused Flag
#define FLAG_UNUSED_0x390                                           0x390 // Unused Flag
#define FLAG_UNUSED_0x391                                           0x391 // Unused Flag
#define FLAG_UNUSED_0x392                                           0x392 // Unused Flag
#define FLAG_UNUSED_0x393                                           0x393 // Unused Flag
#define FLAG_UNUSED_0x394                                           0x394 // Unused Flag
#define FLAG_UNUSED_0x395                                           0x395 // Unused Flag
#define FLAG_HIDE_BATTLE_TOWER_REPORTER                             0x396
#define FLAG_UNUSED_0x397                                           0x397 // Unused Flag
#define FLAG_UNUSED_0x398                                           0x398 // Unused Flag
#define FLAG_UNUSED_0x399                                           0x399 // Unused Flag
#define FLAG_UNUSED_0x39A                                           0x39A // Unused Flag
#define FLAG_UNUSED_0x39B                                           0x39B // Unused Flag
#define FLAG_UNUSED_0x39C                                           0x39C // Unused Flag
#define FLAG_UNUSED_0x39D                                           0x39D // Unused Flag
#define FLAG_UNUSED_0x39E                                           0x39E // Unused Flag
#define FLAG_UNUSED_0x39F                                           0x39F // Unused Flag
#define FLAG_UNUSED_0x3A0                                           0x3A0 // Unused Flag
#define FLAG_UNUSED_0x3A1                                           0x3A1 // Unused Flag
#define FLAG_UNUSED_0x3A2                                           0x3A2 // Unused Flag
#define FLAG_HIDE_RUSTURF_TUNNEL_ROCK_1                             0x3A3
#define FLAG_HIDE_RUSTURF_TUNNEL_ROCK_2                             0x3A4
#define FLAG_UNUSED_0x3A5                                           0x3A5 // Unused Flag
#define FLAG_UNUSED_0x3A6                                           0x3A6 // Unused Flag
#define FLAG_UNUSED_0x3A7                                           0x3A7 // Unused Flag
#define FLAG_UNUSED_0x3A8                                           0x3A8 // Unused Flag
#define FLAG_UNUSED_0x3A9                                           0x3A9 // Unused Flag
#define FLAG_UNUSED_0x3AA                                           0x3AA // Unused Flag
#define FLAG_UNUSED_0x3AB                                           0x3AB // Unused Flag
#define FLAG_UNUSED_0x3AC                                           0x3AC // Unused Flag
#define FLAG_UNUSED_0x3AD                                           0x3AD // Unused Flag
#define FLAG_UNUSED_0x3AE                                           0x3AE // Unused Flag
#define FLAG_UNUSED_0x3AF                                           0x3AF // Unused Flag
#define FLAG_UNUSED_0x3B0                                           0x3B0 // Unused Flag
#define FLAG_UNUSED_0x3B1                                           0x3B1 // Unused Flag
#define FLAG_UNUSED_0x3B2                                           0x3B2 // Unused Flag
#define FLAG_UNUSED_0x3B3                                           0x3B3 // Unused Flag
#define FLAG_HIDE_SLATEPORT_CITY_TM_SALESMAN                        0x3B4
#define FLAG_UNUSED_0x3B5                                           0x3B5 // Unused Flag
#define FLAG_UNUSED_0x3B6                                           0x3B6 // Unused Flag
#define FLAG_UNUSED_0x3B7                                           0x3B7 // Unused Flag
#define FLAG_UNUSED_0x3B8                                           0x3B8 // Unused Flag
#define FLAG_UNUSED_0x3B9                                           0x3B9 // Unused Flag
#define FLAG_UNUSED_0x3BA                                           0x3BA // Unused Flag
#define FLAG_UNUSED_0x3BB                                           0x3BB // Unused Flag
#define FLAG_UNUSED_0x3BC                                           0x3BC // Unused Flag
#define FLAG_UNUSED_0x3BD                                           0x3BD // Unused Flag
#define FLAG_UNUSED_0x3BE                                           0x3BE // Unused Flag
#define FLAG_UNUSED_0x3BF                                           0x3BF // Unused Flag
#define FLAG_UNUSED_0x3C0                                           0x3C0 // Unused Flag
#define FLAG_UNUSED_0x3C1                                           0x3C1 // Unused Flag
#define FLAG_UNUSED_0x3C2                                           0x3C2 // Unused Flag
#define FLAG_UNUSED_0x3C3                                           0x3C3 // Unused Flag
#define FLAG_UNUSED_0x3C4                                           0x3C4 // Unused Flag
#define FLAG_UNUSED_0x3C5                                           0x3C5 // Unused Flag
#define FLAG_UNUSED_0x3C6                                           0x3C6 // Unused Flag
#define FLAG_UNUSED_0x3C7                                           0x3C7 // Unused Flag
#define FLAG_UNUSED_0x3C8                                           0x3C8 // Unused Flag
#define FLAG_UNUSED_0x3C9                                           0x3C9 // Unused Flag
#define FLAG_UNUSED_0x3CA                                           0x3CA // Unused Flag
#define FLAG_UNUSED_0x3CB                                           0x3CB // Unused Flag
#define FLAG_UNUSED_0x3CC                                           0x3CC // Unused Flag
#define FLAG_UNUSED_0x3CD                                           0x3CD // Unused Flag
#define FLAG_UNUSED_0x3CE                                           0x3CE // Unused Flag
#define FLAG_UNUSED_0x3CF                                           0x3CF // Unused Flag
#define FLAG_UNUSED_0x3D0                                           0x3D0 // Unused Flag
#define FLAG_UNUSED_0x3D1                                           0x3D1 // Unused Flag
#define FLAG_UNUSED_0x3D2                                           0x3D2 // Unused Flag
#define FLAG_UNUSED_0x3D3                                           0x3D3 // Unused Flag
#define FLAG_UNUSED_0x3D4                                           0x3D4 // Unused Flag
#define FLAG_UNUSED_0x3D5                                           0x3D5 // Unused Flag
#define FLAG_UNUSED_0x3D6                                           0x3D6 // Unused Flag
#define FLAG_UNUSED_0x3D7                                           0x3D7 // Unused Flag
#define FLAG_HIDE_VERDANTURF_TOWN_WANDAS_HOUSE_WANDA                0x3D8
#define FLAG_UNUSED_0x3D9                                           0x3D9 // Unused Flag
#define FLAG_UNUSED_0x3DA                                           0x3DA // Unused Flag
#define FLAG_UNUSED_0x3DB                                           0x3DB // Unused Flag
#define FLAG_UNUSED_0x3DC                                           0x3DC // Unused Flag
#define FLAG_UNUSED_0x3DD                                           0x3DD // Unused Flag
#define FLAG_UNUSED_0x3DE                                           0x3DE // Unused Flag
#define FLAG_UNUSED_0x3DF                                           0x3DF // Unused Flag
#define FLAG_UNUSED_0x3E0                                           0x3E0 // Unused Flag
#define FLAG_UNUSED_0x3E1                                           0x3E1 // Unused Flag
#define FLAG_UNUSED_0x3E2                                           0x3E2 // Unused Flag
#define FLAG_UNUSED_0x3E3                                           0x3E3 // Unused Flag
#define FLAG_HIDE_SOOTOPOLIS_CITY_RAYQUAZA                          0x3E4
#define FLAG_UNUSED_0x3E5                                           0x3E5 // Unused Flag
#define FLAG_UNUSED_0x3E6                                           0x3E6 // Unused Flag
#define FLAG_UNUSED_0x3E7                                           0x3E7 // Unused Flag

// Item Ball Flags
#define FLAG_UNUSED_0x3E8                                           0x3E8 // Unused Flag
#define FLAG_UNUSED_0x3E9                                           0x3E9 // Unused Flag
#define FLAG_UNUSED_0x3EA                                           0x3EA // Unused Flag
#define FLAG_UNUSED_0x3EB                                           0x3EB // Unused Flag
#define FLAG_UNUSED_0x3EC                                           0x3EC // Unused Flag
#define FLAG_UNUSED_0x3ED                                           0x3ED // Unused Flag
#define FLAG_UNUSED_0x3EE                                           0x3EE // Unused Flag
#define FLAG_UNUSED_0x3EF                                           0x3EF // Unused Flag
#define FLAG_UNUSED_0x3F0                                           0x3F0 // Unused Flag
#define FLAG_UNUSED_0x3F1                                           0x3F1 // Unused Flag
#define FLAG_UNUSED_0x3F2                                           0x3F2 // Unused Flag
#define FLAG_UNUSED_0x3F3                                           0x3F3 // Unused Flag
#define FLAG_UNUSED_0x3F4                                           0x3F4 // Unused Flag
#define FLAG_UNUSED_0x3F5                                           0x3F5 // Unused Flag
#define FLAG_UNUSED_0x3F6                                           0x3F6 // Unused Flag
#define FLAG_UNUSED_0x3F7                                           0x3F7 // Unused Flag
#define FLAG_UNUSED_0x3F8                                           0x3F8 // Unused Flag
#define FLAG_UNUSED_0x3F9                                           0x3F9 // Unused Flag
#define FLAG_UNUSED_0x3FA                                           0x3FA // Unused Flag
#define FLAG_UNUSED_0x3FB                                           0x3FB // Unused Flag
#define FLAG_UNUSED_0x3FC                                           0x3FC // Unused Flag
#define FLAG_UNUSED_0x3FD                                           0x3FD // Unused Flag
#define FLAG_UNUSED_0x3FE                                           0x3FE // Unused Flag
#define FLAG_UNUSED_0x3FF                                           0x3FF // Unused Flag
#define FLAG_UNUSED_0x400                                           0x400 // Unused Flag
#define FLAG_UNUSED_0x401                                           0x401 // Unused Flag
#define FLAG_UNUSED_0x402                                           0x402 // Unused Flag
#define FLAG_UNUSED_0x403                                           0x403 // Unused Flag
#define FLAG_UNUSED_0x404                                           0x404 // Unused Flag
#define FLAG_UNUSED_0x405                                           0x405 // Unused Flag
#define FLAG_UNUSED_0x406                                           0x406 // Unused Flag
#define FLAG_UNUSED_0x407                                           0x407 // Unused Flag
#define FLAG_UNUSED_0x408                                           0x408 // Unused Flag
#define FLAG_UNUSED_0x409                                           0x409 // Unused Flag
#define FLAG_UNUSED_0x40A                                           0x40A // Unused Flag
#define FLAG_UNUSED_0x40B                                           0x40B // Unused Flag
#define FLAG_UNUSED_0x40C                                           0x40C // Unused Flag
#define FLAG_UNUSED_0x40D                                           0x40D // Unused Flag
#define FLAG_UNUSED_0x40E                                           0x40E // Unused Flag
#define FLAG_UNUSED_0x40F                                           0x40F // Unused Flag
#define FLAG_UNUSED_0x410                                           0x410 // Unused Flag
#define FLAG_UNUSED_0x411                                           0x411 // Unused Flag
#define FLAG_UNUSED_0x412                                           0x412 // Unused Flag
#define FLAG_UNUSED_0x413                                           0x413 // Unused Flag
#define FLAG_UNUSED_0x414                                           0x414 // Unused Flag
#define FLAG_UNUSED_0x415                                           0x415 // Unused Flag
#define FLAG_UNUSED_0x416                                           0x416 // Unused Flag
#define FLAG_UNUSED_0x417                                           0x417 // Unused Flag
#define FLAG_UNUSED_0x418                                           0x418 // Unused Flag
#define FLAG_UNUSED_0x419                                           0x419 // Unused Flag
#define FLAG_UNUSED_0x41A                                           0x41A // Unused Flag
#define FLAG_UNUSED_0x41B                                           0x41B // Unused Flag
#define FLAG_UNUSED_0x41C                                           0x41C // Unused Flag
#define FLAG_UNUSED_0x41D                                           0x41D // Unused Flag
#define FLAG_UNUSED_0x41E                                           0x41E // Unused Flag
#define FLAG_UNUSED_0x41F                                           0x41F // Unused Flag
#define FLAG_UNUSED_0x420                                           0x420 // Unused Flag
#define FLAG_UNUSED_0x421                                           0x421 // Unused Flag
#define FLAG_UNUSED_0x422                                           0x422 // Unused Flag
#define FLAG_UNUSED_0x423                                           0x423 // Unused Flag
#define FLAG_UNUSED_0x424                                           0x424 // Unused Flag
#define FLAG_UNUSED_0x425                                           0x425 // Unused Flag
#define FLAG_UNUSED_0x426                                           0x426 // Unused Flag
#define FLAG_UNUSED_0x427                                           0x427 // Unused Flag
#define FLAG_UNUSED_0x428                                           0x428 // Unused Flag
#define FLAG_UNUSED_0x429                                           0x429 // Unused Flag
#define FLAG_UNUSED_0x42A                                           0x42A // Unused Flag
#define FLAG_UNUSED_0x42B                                           0x42B // Unused Flag
#define FLAG_UNUSED_0x42C                                           0x42C // Unused Flag
#define FLAG_UNUSED_0x42D                                           0x42D // Unused Flag
#define FLAG_UNUSED_0x42E                                           0x42E // Unused Flag
#define FLAG_UNUSED_0x42F                                           0x42F // Unused Flag
#define FLAG_UNUSED_0x430                                           0x430 // Unused Flag
#define FLAG_UNUSED_0x431                                           0x431 // Unused Flag
#define FLAG_UNUSED_0x432                                           0x432 // Unused Flag
#define FLAG_UNUSED_0x433                                           0x433 // Unused Flag
#define FLAG_UNUSED_0x434                                           0x434 // Unused Flag
#define FLAG_UNUSED_0x435                                           0x435 // Unused Flag
#define FLAG_UNUSED_0x436                                           0x436 // Unused Flag
#define FLAG_UNUSED_0x437                                           0x437 // Unused Flag
#define FLAG_UNUSED_0x438                                           0x438 // Unused Flag
#define FLAG_UNUSED_0x439                                           0x439 // Unused Flag
#define FLAG_UNUSED_0x43A                                           0x43A // Unused Flag
#define FLAG_UNUSED_0x43B                                           0x43B // Unused Flag
#define FLAG_UNUSED_0x43C                                           0x43C // Unused Flag
#define FLAG_UNUSED_0x43D                                           0x43D // Unused Flag
#define FLAG_UNUSED_0x43E                                           0x43E // Unused Flag
#define FLAG_UNUSED_0x43F                                           0x43F // Unused Flag
#define FLAG_UNUSED_0x440                                           0x440 // Unused Flag
#define FLAG_UNUSED_0x441                                           0x441 // Unused Flag
#define FLAG_UNUSED_0x442                                           0x442 // Unused Flag
#define FLAG_UNUSED_0x443                                           0x443 // Unused Flag
#define FLAG_UNUSED_0x444                                           0x444 // Unused Flag
#define FLAG_UNUSED_0x445                                           0x445 // Unused Flag
#define FLAG_UNUSED_0x446                                           0x446 // Unused Flag
#define FLAG_UNUSED_0x447                                           0x447 // Unused Flag
#define FLAG_UNUSED_0x448                                           0x448 // Unused Flag
#define FLAG_UNUSED_0x449                                           0x449 // Unused Flag
#define FLAG_UNUSED_0x44A                                           0x44A // Unused Flag
#define FLAG_UNUSED_0x44B                                           0x44B // Unused Flag
#define FLAG_UNUSED_0x44C                                           0x44C // Unused Flag
#define FLAG_UNUSED_0x44D                                           0x44D // Unused Flag
#define FLAG_UNUSED_0x44E                                           0x44E // Unused Flag
#define FLAG_UNUSED_0x44F                                           0x44F // Unused Flag
#define FLAG_UNUSED_0x450                                           0x450 // Unused Flag
#define FLAG_UNUSED_0x451                                           0x451 // Unused Flag
#define FLAG_UNUSED_0x452                                           0x452 // Unused Flag
#define FLAG_UNUSED_0x453                                           0x453 // Unused Flag
#define FLAG_UNUSED_0x454                                           0x454 // Unused Flag
#define FLAG_UNUSED_0x455                                           0x455 // Unused Flag
#define FLAG_UNUSED_0x456                                           0x456 // Unused Flag
#define FLAG_UNUSED_0x457                                           0x457 // Unused Flag
#define FLAG_UNUSED_0x458                                           0x458 // Unused Flag
#define FLAG_UNUSED_0x459                                           0x459 // Unused Flag
#define FLAG_UNUSED_0x45A                                           0x45A // Unused Flag
#define FLAG_UNUSED_0x45B                                           0x45B // Unused Flag
#define FLAG_UNUSED_0x45C                                           0x45C // Unused Flag
#define FLAG_UNUSED_0x45D                                           0x45D // Unused Flag
#define FLAG_UNUSED_0x45E                                           0x45E // Unused Flag
#define FLAG_UNUSED_0x45F                                           0x45F // Unused Flag
#define FLAG_UNUSED_0x460                                           0x460 // Unused Flag
#define FLAG_UNUSED_0x461                                           0x461 // Unused Flag
#define FLAG_UNUSED_0x462                                           0x462 // Unused Flag
#define FLAG_UNUSED_0x463                                           0x463 // Unused Flag
#define FLAG_UNUSED_0x464                                           0x464 // Unused Flag
#define FLAG_UNUSED_0x465                                           0x465 // Unused Flag
#define FLAG_UNUSED_0x466                                           0x466 // Unused Flag
#define FLAG_UNUSED_0x467                                           0x467 // Unused Flag
#define FLAG_UNUSED_0x468                                           0x468 // Unused Flag
#define FLAG_UNUSED_0x469                                           0x469 // Unused Flag
#define FLAG_UNUSED_0x46A                                           0x46A // Unused Flag
#define FLAG_UNUSED_0x46B                                           0x46B // Unused Flag
#define FLAG_UNUSED_0x46C                                           0x46C // Unused Flag
#define FLAG_UNUSED_0x46D                                           0x46D // Unused Flag
#define FLAG_UNUSED_0x46E                                           0x46E // Unused Flag
#define FLAG_UNUSED_0x46F                                           0x46F // Unused Flag
#define FLAG_UNUSED_0x470                                           0x470 // Unused Flag
#define FLAG_UNUSED_0x471                                           0x471 // Unused Flag
#define FLAG_UNUSED_0x472                                           0x472 // Unused Flag
#define FLAG_UNUSED_0x473                                           0x473 // Unused Flag
#define FLAG_UNUSED_0x474                                           0x474 // Unused Flag
#define FLAG_UNUSED_0x475                                           0x475 // Unused Flag
#define FLAG_UNUSED_0x476                                           0x476 // Unused Flag
#define FLAG_UNUSED_0x477                                           0x477 // Unused Flag
#define FLAG_UNUSED_0x478                                           0x478 // Unused Flag
#define FLAG_UNUSED_0x479                                           0x479 // Unused Flag
#define FLAG_UNUSED_0x47A                                           0x47A // Unused Flag
#define FLAG_UNUSED_0x47B                                           0x47B // Unused Flag
#define FLAG_UNUSED_0x47C                                           0x47C // Unused Flag
#define FLAG_UNUSED_0x47D                                           0x47D // Unused Flag
#define FLAG_UNUSED_0x47E                                           0x47E // Unused Flag
#define FLAG_UNUSED_0x47F                                           0x47F // Unused Flag
#define FLAG_UNUSED_0x480                                           0x480 // Unused Flag
#define FLAG_UNUSED_0x481                                           0x481 // Unused Flag
#define FLAG_UNUSED_0x482                                           0x482 // Unused Flag
#define FLAG_UNUSED_0x483                                           0x483 // Unused Flag
#define FLAG_UNUSED_0x484                                           0x484 // Unused Flag
#define FLAG_UNUSED_0x485                                           0x485 // Unused Flag
#define FLAG_UNUSED_0x486                                           0x486 // Unused Flag
#define FLAG_UNUSED_0x487                                           0x487 // Unused Flag
#define FLAG_UNUSED_0x488                                           0x488 // Unused Flag
#define FLAG_UNUSED_0x489                                           0x489 // Unused Flag
#define FLAG_UNUSED_0x48A                                           0x48A // Unused Flag
#define FLAG_UNUSED_0x48B                                           0x48B // Unused Flag
#define FLAG_UNUSED_0x48C                                           0x48C // Unused Flag
#define FLAG_UNUSED_0x48D                                           0x48D // Unused Flag
#define FLAG_UNUSED_0x48E                                           0x48E // Unused Flag
#define FLAG_UNUSED_0x48F                                           0x48F // Unused Flag
#define FLAG_UNUSED_0x490                                           0x490 // Unused Flag
#define FLAG_UNUSED_0x491                                           0x491 // Unused Flag
#define FLAG_UNUSED_0x492                                           0x492 // Unused Flag

#define FLAG_UNUSED_0x493                                           0x493 // Unused Flag
#define FLAG_UNUSED_0x494                                           0x494 // Unused Flag
#define FLAG_UNUSED_0x495                                           0x495 // Unused Flag
#define FLAG_UNUSED_0x496                                           0x496 // Unused Flag
#define FLAG_UNUSED_0x497                                           0x497 // Unused Flag
#define FLAG_UNUSED_0x498                                           0x498 // Unused Flag
#define FLAG_UNUSED_0x499                                           0x499 // Unused Flag
#define FLAG_UNUSED_0x49A                                           0x49A // Unused Flag
#define FLAG_UNUSED_0x49B                                           0x49B // Unused Flag
#define FLAG_UNUSED_0x49C                                           0x49C // Unused Flag
#define FLAG_UNUSED_0x49D                                           0x49D // Unused Flag
#define FLAG_UNUSED_0x49E                                           0x49E // Unused Flag
#define FLAG_UNUSED_0x49F                                           0x49F // Unused Flag
#define FLAG_UNUSED_0x4A0                                           0x4A0 // Unused Flag
#define FLAG_UNUSED_0x4A1                                           0x4A1 // Unused Flag
#define FLAG_UNUSED_0x4A2                                           0x4A2 // Unused Flag
#define FLAG_UNUSED_0x4A3                                           0x4A3 // Unused Flag
#define FLAG_UNUSED_0x4A4                                           0x4A4 // Unused Flag
#define FLAG_UNUSED_0x4A5                                           0x4A5 // Unused Flag
#define FLAG_UNUSED_0x4A6                                           0x4A6 // Unused Flag
#define FLAG_UNUSED_0x4A7                                           0x4A7 // Unused Flag
#define FLAG_UNUSED_0x4A8                                           0x4A8 // Unused Flag
#define FLAG_UNUSED_0x4A9                                           0x4A9 // Unused Flag
#define FLAG_UNUSED_0x4AA                                           0x4AA // Unused Flag
#define FLAG_UNUSED_0x4AB                                           0x4AB // Unused Flag
#define FLAG_UNUSED_0x4AC                                           0x4AC // Unused Flag
#define FLAG_UNUSED_0x4AD                                           0x4AD // Unused Flag
#define FLAG_UNUSED_0x4AE                                           0x4AE // Unused Flag
#define FLAG_UNUSED_0x4AF                                           0x4AF // Unused Flag
#define FLAG_UNUSED_0x4B0                                           0x4B0 // Unused Flag
#define FLAG_UNUSED_0x4B1                                           0x4B1 // Unused Flag
#define FLAG_UNUSED_0x4B2                                           0x4B2 // Unused Flag
#define FLAG_UNUSED_0x4B3                                           0x4B3 // Unused Flag
#define FLAG_UNUSED_0x4B4                                           0x4B4 // Unused Flag
#define FLAG_UNUSED_0x4B5                                           0x4B5 // Unused Flag
#define FLAG_UNUSED_0x4B6                                           0x4B6 // Unused Flag
#define FLAG_UNUSED_0x4B7                                           0x4B7 // Unused Flag
#define FLAG_UNUSED_0x4B8                                           0x4B8 // Unused Flag
#define FLAG_UNUSED_0x4B9                                           0x4B9 // Unused Flag
#define FLAG_UNUSED_0x4BA                                           0x4BA // Unused Flag
#define FLAG_UNUSED_0x4BB                                           0x4BB // Unused Flag
#define FLAG_UNUSED_0x4BC                                           0x4BC // Unused Flag
#define FLAG_UNUSED_0x4BD                                           0x4BD // Unused Flag
#define FLAG_UNUSED_0x4BE                                           0x4BE // Unused Flag
#define FLAG_UNUSED_0x4BF                                           0x4BF // Unused Flag
#define FLAG_UNUSED_0x4C0                                           0x4C0 // Unused Flag
#define FLAG_UNUSED_0x4C1                                           0x4C1 // Unused Flag
#define FLAG_UNUSED_0x4C2                                           0x4C2 // Unused Flag
#define FLAG_UNUSED_0x4C3                                           0x4C3 // Unused Flag
#define FLAG_UNUSED_0x4C4                                           0x4C4 // Unused Flag
#define FLAG_UNUSED_0x4C5                                           0x4C5 // Unused Flag
#define FLAG_UNUSED_0x4C6                                           0x4C6 // Unused Flag
#define FLAG_UNUSED_0x4C7                                           0x4C7 // Unused Flag
#define FLAG_UNUSED_0x4C8                                           0x4C8 // Unused Flag
#define FLAG_UNUSED_0x4C9                                           0x4C9 // Unused Flag
#define FLAG_UNUSED_0x4CA                                           0x4CA // Unused Flag
#define FLAG_UNUSED_0x4CB                                           0x4CB // Unused Flag
#define FLAG_UNUSED_0x4CC                                           0x4CC // Unused Flag
#define FLAG_UNUSED_0x4CD                                           0x4CD // Unused Flag
#define FLAG_UNUSED_0x4CE                                           0x4CE // Unused Flag
#define FLAG_UNUSED_0x4CF                                           0x4CF // Unused Flag
#define FLAG_UNUSED_0x4D0                                           0x4D0 // Unused Flag
#define FLAG_UNUSED_0x4D1                                           0x4D1 // Unused Flag
#define FLAG_UNUSED_0x4D2                                           0x4D2 // Unused Flag
#define FLAG_UNUSED_0x4D3                                           0x4D3 // Unused Flag
#define FLAG_UNUSED_0x4D4                                           0x4D4 // Unused Flag
#define FLAG_UNUSED_0x4D5                                           0x4D5 // Unused Flag
#define FLAG_UNUSED_0x4D6                                           0x4D6 // Unused Flag
#define FLAG_UNUSED_0x4D7                                           0x4D7 // Unused Flag
#define FLAG_UNUSED_0x4D8                                           0x4D8 // Unused Flag
#define FLAG_UNUSED_0x4D9                                           0x4D9 // Unused Flag
#define FLAG_UNUSED_0x4DA                                           0x4DA // Unused Flag
#define FLAG_UNUSED_0x4DB                                           0x4DB // Unused Flag
#define FLAG_UNUSED_0x4DC                                           0x4DC // Unused Flag
#define FLAG_UNUSED_0x4DD                                           0x4DD // Unused Flag
#define FLAG_UNUSED_0x4DE                                           0x4DE // Unused Flag
#define FLAG_UNUSED_0x4DF                                           0x4DF // Unused Flag
#define FLAG_UNUSED_0x4E0                                           0x4E0 // Unused Flag
#define FLAG_UNUSED_0x4E1                                           0x4E1 // Unused Flag
#define FLAG_UNUSED_0x4E2                                           0x4E2 // Unused Flag
#define FLAG_UNUSED_0x4E3                                           0x4E3 // Unused Flag
#define FLAG_UNUSED_0x4E4                                           0x4E4 // Unused Flag
#define FLAG_UNUSED_0x4E5                                           0x4E5 // Unused Flag
#define FLAG_UNUSED_0x4E6                                           0x4E6 // Unused Flag
#define FLAG_UNUSED_0x4E7                                           0x4E7 // Unused Flag
#define FLAG_UNUSED_0x4E8                                           0x4E8 // Unused Flag
#define FLAG_UNUSED_0x4E9                                           0x4E9 // Unused Flag
#define FLAG_UNUSED_0x4EA                                           0x4EA // Unused Flag
#define FLAG_UNUSED_0x4EB                                           0x4EB // Unused Flag
#define FLAG_UNUSED_0x4EC                                           0x4EC // Unused Flag
#define FLAG_UNUSED_0x4ED                                           0x4ED // Unused Flag
#define FLAG_UNUSED_0x4EE                                           0x4EE // Unused Flag
#define FLAG_UNUSED_0x4EF                                           0x4EF // Unused Flag

#define FLAG_UNUSED_0x4F0                                           0x4F0 // Unused Flag
#define FLAG_DEFEATED_DEWFORD_GYM                                   0x4F1
#define FLAG_UNUSED_0x4F2                                           0x4F2 // Unused Flag
#define FLAG_DEFEATED_LAVARIDGE_GYM                                 0x4F3
#define FLAG_DEFEATED_PETALBURG_GYM                                 0x4F4
#define FLAG_UNUSED_0x4F5                                           0x4F5 // Unused Flag
#define FLAG_DEFEATED_MOSSDEEP_GYM                                  0x4F6
#define FLAG_DEFEATED_SOOTOPOLIS_GYM                                0x4F7
#define FLAG_UNUSED_0x4F8                                           0x4F8 // Unused Flag

#define FLAG_UNUSED_0x4F9                                           0x4F9 // Unused Flag
#define FLAG_UNUSED_0x4FA                                           0x4FA // Unused Flag

#define FLAG_DEFEATED_ELITE_4_SIDNEY                                0x4FB
#define FLAG_DEFEATED_ELITE_4_PHOEBE                                0x4FC
#define FLAG_DEFEATED_ELITE_4_GLACIA                                0x4FD
#define FLAG_DEFEATED_ELITE_4_DRAKE                                 0x4FE

#define FLAG_UNUSED_0x4FF                                           0x4FF // Unused Flag

// Trainer Flags
// Trainer flags occupy 0x500 - 0x85F, the last 9 of which are unused
// See constants/opponents.h. The values there + FLAG_TRAINER_FLAG_START are the flag IDs

#define TRAINER_FLAGS_START                                         0x500
#define TRAINER_FLAGS_END                                           (TRAINER_FLAGS_START + MAX_TRAINERS_COUNT - 1) // 0x85F

// System Flags

#define SYSTEM_FLAGS                                   (TRAINER_FLAGS_END + 1) // 0x860

#define FLAG_SYS_POKEMON_GET                         (SYSTEM_FLAGS + 0x0) // FLAG_0x860
#define FLAG_SYS_POKEDEX_GET                         (SYSTEM_FLAGS + 0x1)
#define FLAG_SYS_POKENAV_GET                         (SYSTEM_FLAGS + 0x2)
#define FLAG_UNUSED_0x863                            (SYSTEM_FLAGS + 0x3) // Unused Flag
#define FLAG_SYS_GAME_CLEAR                          (SYSTEM_FLAGS + 0x4)
#define FLAG_SYS_CHAT_USED                           (SYSTEM_FLAGS + 0x5)
#define FLAG_UNLOCKED_TRENDY_SAYINGS                 (SYSTEM_FLAGS + 0x6)

// Badges
#define FLAG_BADGE01_GET                             (SYSTEM_FLAGS + 0x7)
#define FLAG_BADGE02_GET                             (SYSTEM_FLAGS + 0x8)
#define FLAG_BADGE03_GET                             (SYSTEM_FLAGS + 0x9)
#define FLAG_BADGE04_GET                             (SYSTEM_FLAGS + 0xA)
#define FLAG_BADGE05_GET                             (SYSTEM_FLAGS + 0xB)
#define FLAG_BADGE06_GET                             (SYSTEM_FLAGS + 0xC)
#define FLAG_BADGE07_GET                             (SYSTEM_FLAGS + 0xD)
#define FLAG_BADGE08_GET                             (SYSTEM_FLAGS + 0xE)
#define NUM_BADGES                                   (1 + FLAG_BADGE08_GET - FLAG_BADGE01_GET)

// Towns and Cities
#define FLAG_VISITED_LITTLEROOT_TOWN                (SYSTEM_FLAGS + 0xF)
#define FLAG_VISITED_OLDALE_TOWN                    (SYSTEM_FLAGS + 0x10)
#define FLAG_VISITED_DEWFORD_TOWN                   (SYSTEM_FLAGS + 0x11)
#define FLAG_VISITED_LAVARIDGE_TOWN                 (SYSTEM_FLAGS + 0x12)
#define FLAG_VISITED_FALLARBOR_TOWN                 (SYSTEM_FLAGS + 0x13)
#define FLAG_VISITED_VERDANTURF_TOWN                (SYSTEM_FLAGS + 0x14)
#define FLAG_VISITED_PACIFIDLOG_TOWN                (SYSTEM_FLAGS + 0x15)
#define FLAG_VISITED_PETALBURG_CITY                 (SYSTEM_FLAGS + 0x16)
#define FLAG_VISITED_SLATEPORT_CITY                 (SYSTEM_FLAGS + 0x17)
#define FLAG_VISITED_MAUVILLE_CITY                  (SYSTEM_FLAGS + 0x18)
#define FLAG_VISITED_RUSTBORO_CITY                  (SYSTEM_FLAGS + 0x19)
#define FLAG_VISITED_FORTREE_CITY                   (SYSTEM_FLAGS + 0x1A)
#define FLAG_VISITED_LILYCOVE_CITY                  (SYSTEM_FLAGS + 0x1B)
#define FLAG_VISITED_MOSSDEEP_CITY                  (SYSTEM_FLAGS + 0x1C)
#define FLAG_VISITED_SOOTOPOLIS_CITY                (SYSTEM_FLAGS + 0x1D)
#define FLAG_VISITED_EVER_GRANDE_CITY               (SYSTEM_FLAGS + 0x1E)

#define FLAG_IS_CHAMPION                            (SYSTEM_FLAGS + 0x1F) // Seems to be related to linking.
#define FLAG_NURSE_UNION_ROOM_REMINDER              (SYSTEM_FLAGS + 0x20)

#define FLAG_UNUSED_0x881                           (SYSTEM_FLAGS + 0x21) // Unused Flag
#define FLAG_UNUSED_0x882                           (SYSTEM_FLAGS + 0x22) // Unused Flag
#define FLAG_UNUSED_0x883                           (SYSTEM_FLAGS + 0x23) // Unused Flag
#define FLAG_UNUSED_0x884                           (SYSTEM_FLAGS + 0x24) // Unused Flag
#define FLAG_UNUSED_0x885                           (SYSTEM_FLAGS + 0x25) // Unused Flag
#define FLAG_UNUSED_0x886                           (SYSTEM_FLAGS + 0x26) // Unused Flag
#define FLAG_UNUSED_0x887                           (SYSTEM_FLAGS + 0x27) // Unused Flag

#define FLAG_SYS_USE_FLASH                          (SYSTEM_FLAGS + 0x28)
#define FLAG_SYS_USE_STRENGTH                       (SYSTEM_FLAGS + 0x29)
#define FLAG_SYS_WEATHER_CTRL                       (SYSTEM_FLAGS + 0x2A)
#define FLAG_SYS_CYCLING_ROAD                       (SYSTEM_FLAGS + 0x2B)
#define FLAG_SYS_SAFARI_MODE                        (SYSTEM_FLAGS + 0x2C)
#define FLAG_SYS_CRUISE_MODE                        (SYSTEM_FLAGS + 0x2D)

#define FLAG_UNUSED_0x88E                           (SYSTEM_FLAGS + 0x2E) // Unused Flag
#define FLAG_UNUSED_0x88F                           (SYSTEM_FLAGS + 0x2F) // Unused Flag

#define FLAG_SYS_TV_HOME                            (SYSTEM_FLAGS + 0x30)
#define FLAG_SYS_TV_WATCH                           (SYSTEM_FLAGS + 0x31)
#define FLAG_SYS_TV_START                           (SYSTEM_FLAGS + 0x32)
#define FLAG_SYS_CHANGED_DEWFORD_TREND              (SYSTEM_FLAGS + 0x33)
#define FLAG_SYS_MIX_RECORD                         (SYSTEM_FLAGS + 0x34)
#define FLAG_SYS_CLOCK_SET                          (SYSTEM_FLAGS + 0x35)
#define FLAG_SYS_NATIONAL_DEX                       (SYSTEM_FLAGS + 0x36)
#define FLAG_SYS_CAVE_SHIP                          (SYSTEM_FLAGS + 0x37) // Unused Flag, leftover from R/S debug, presumably used by Emerald's debug too
#define FLAG_SYS_CAVE_WONDER                        (SYSTEM_FLAGS + 0x38) // Unused Flag, same as above
#define FLAG_SYS_CAVE_BATTLE                        (SYSTEM_FLAGS + 0x39) // Unused Flag, same as above
#define FLAG_SYS_SHOAL_TIDE                         (SYSTEM_FLAGS + 0x3A)
#define FLAG_SYS_RIBBON_GET                         (SYSTEM_FLAGS + 0x3B)

#define FLAG_LANDMARK_FLOWER_SHOP                   (SYSTEM_FLAGS + 0x3C)
#define FLAG_LANDMARK_MR_BRINEY_HOUSE               (SYSTEM_FLAGS + 0x3D)
#define FLAG_LANDMARK_ABANDONED_SHIP                (SYSTEM_FLAGS + 0x3E)
#define FLAG_LANDMARK_SEASHORE_HOUSE                (SYSTEM_FLAGS + 0x3F)
#define FLAG_LANDMARK_NEW_MAUVILLE                  (SYSTEM_FLAGS + 0x40)
#define FLAG_LANDMARK_OLD_LADY_REST_SHOP            (SYSTEM_FLAGS + 0x41)
#define FLAG_LANDMARK_TRICK_HOUSE                   (SYSTEM_FLAGS + 0x42)
#define FLAG_LANDMARK_WINSTRATE_FAMILY              (SYSTEM_FLAGS + 0x43)
#define FLAG_LANDMARK_GLASS_WORKSHOP                (SYSTEM_FLAGS + 0x44)
#define FLAG_LANDMARK_LANETTES_HOUSE                (SYSTEM_FLAGS + 0x45)
#define FLAG_LANDMARK_POKEMON_DAYCARE               (SYSTEM_FLAGS + 0x46)
#define FLAG_LANDMARK_SEAFLOOR_CAVERN               (SYSTEM_FLAGS + 0x47)
#define FLAG_LANDMARK_BATTLE_FRONTIER               (SYSTEM_FLAGS + 0x48)
#define FLAG_LANDMARK_SOUTHERN_ISLAND               (SYSTEM_FLAGS + 0x49)
#define FLAG_LANDMARK_FIERY_PATH                    (SYSTEM_FLAGS + 0x4A)

#define FLAG_SYS_PC_LANETTE                         (SYSTEM_FLAGS + 0x4B)
#define FLAG_SYS_MYSTERY_EVENT_ENABLE               (SYSTEM_FLAGS + 0x4C)
#define FLAG_SYS_ENC_UP_ITEM                        (SYSTEM_FLAGS + 0x4D)
#define FLAG_SYS_ENC_DOWN_ITEM                      (SYSTEM_FLAGS + 0x4E)
#define FLAG_SYS_BRAILLE_DIG                        (SYSTEM_FLAGS + 0x4F)
#define FLAG_SYS_REGIROCK_PUZZLE_COMPLETED          (SYSTEM_FLAGS + 0x50)
#define FLAG_SYS_BRAILLE_REGICE_COMPLETED           (SYSTEM_FLAGS + 0x51)
#define FLAG_SYS_REGISTEEL_PUZZLE_COMPLETED         (SYSTEM_FLAGS + 0x52)
#define FLAG_ENABLE_SHIP_SOUTHERN_ISLAND            (SYSTEM_FLAGS + 0x53)

#define FLAG_LANDMARK_POKEMON_LEAGUE                (SYSTEM_FLAGS + 0x54)
#define FLAG_LANDMARK_ISLAND_CAVE                   (SYSTEM_FLAGS + 0x55)
#define FLAG_LANDMARK_DESERT_RUINS                  (SYSTEM_FLAGS + 0x56)
#define FLAG_LANDMARK_FOSSIL_MANIACS_HOUSE          (SYSTEM_FLAGS + 0x57)
#define FLAG_LANDMARK_SCORCHED_SLAB                 (SYSTEM_FLAGS + 0x58)
#define FLAG_LANDMARK_ANCIENT_TOMB                  (SYSTEM_FLAGS + 0x59)
#define FLAG_LANDMARK_TUNNELERS_REST_HOUSE          (SYSTEM_FLAGS + 0x5A)
#define FLAG_LANDMARK_HUNTERS_HOUSE                 (SYSTEM_FLAGS + 0x5B)
#define FLAG_LANDMARK_SEALED_CHAMBER                (SYSTEM_FLAGS + 0x5C)

#define FLAG_SYS_TV_LATIAS_LATIOS                   (SYSTEM_FLAGS + 0x5D)

#define FLAG_LANDMARK_SKY_PILLAR                    (SYSTEM_FLAGS + 0x5E)

#define FLAG_SYS_SHOAL_ITEM                         (SYSTEM_FLAGS + 0x5F)
#define FLAG_SYS_B_DASH                             (SYSTEM_FLAGS + 0x60) // RECEIVED Running Shoes
#define FLAG_SYS_CTRL_OBJ_DELETE                    (SYSTEM_FLAGS + 0x61)
#define FLAG_SYS_RESET_RTC_ENABLE                   (SYSTEM_FLAGS + 0x62)

#define FLAG_LANDMARK_BERRY_MASTERS_HOUSE           (SYSTEM_FLAGS + 0x63)

#define FLAG_SYS_TOWER_SILVER                       (SYSTEM_FLAGS + 0x64)
#define FLAG_SYS_TOWER_GOLD                         (SYSTEM_FLAGS + 0x65)
#define FLAG_SYS_DOME_SILVER                        (SYSTEM_FLAGS + 0x66)
#define FLAG_SYS_DOME_GOLD                          (SYSTEM_FLAGS + 0x67)
#define FLAG_SYS_PALACE_SILVER                      (SYSTEM_FLAGS + 0x68)
#define FLAG_SYS_PALACE_GOLD                        (SYSTEM_FLAGS + 0x69)
#define FLAG_SYS_ARENA_SILVER                       (SYSTEM_FLAGS + 0x6A)
#define FLAG_SYS_ARENA_GOLD                         (SYSTEM_FLAGS + 0x6B)
#define FLAG_SYS_FACTORY_SILVER                     (SYSTEM_FLAGS + 0x6C)
#define FLAG_SYS_FACTORY_GOLD                       (SYSTEM_FLAGS + 0x6D)
#define FLAG_SYS_PIKE_SILVER                        (SYSTEM_FLAGS + 0x6E)
#define FLAG_SYS_PIKE_GOLD                          (SYSTEM_FLAGS + 0x6F)
#define FLAG_SYS_PYRAMID_SILVER                     (SYSTEM_FLAGS + 0x70)
#define FLAG_SYS_PYRAMID_GOLD                       (SYSTEM_FLAGS + 0x71)
#define FLAG_SYS_FRONTIER_PASS                      (SYSTEM_FLAGS + 0x72)

#define FLAG_MAP_SCRIPT_CHECKED_DEOXYS              (SYSTEM_FLAGS + 0x73)
#define FLAG_DEOXYS_ROCK_COMPLETE                   (SYSTEM_FLAGS + 0x74)
#define FLAG_ENABLE_SHIP_BIRTH_ISLAND               (SYSTEM_FLAGS + 0x75)
#define FLAG_ENABLE_SHIP_FARAWAY_ISLAND             (SYSTEM_FLAGS + 0x76)

#define FLAG_SHOWN_BOX_WAS_FULL_MESSAGE             (SYSTEM_FLAGS + 0x77)

#define FLAG_ARRIVED_ON_FARAWAY_ISLAND              (SYSTEM_FLAGS + 0x78)
#define FLAG_ARRIVED_AT_MARINE_CAVE_EMERGE_SPOT     (SYSTEM_FLAGS + 0x79)
#define FLAG_ARRIVED_AT_TERRA_CAVE_ENTRANCE         (SYSTEM_FLAGS + 0x7A)

#define FLAG_SYS_MYSTERY_GIFT_ENABLE                (SYSTEM_FLAGS + 0x7B)

#define FLAG_ENTERED_MIRAGE_TOWER                   (SYSTEM_FLAGS + 0x7C)
#define FLAG_LANDMARK_ALTERING_CAVE                 (SYSTEM_FLAGS + 0x7D)
#define FLAG_LANDMARK_DESERT_UNDERPASS              (SYSTEM_FLAGS + 0x7E)
#define FLAG_LANDMARK_ARTISAN_CAVE                  (SYSTEM_FLAGS + 0x7F)
#define FLAG_ENABLE_SHIP_NAVEL_ROCK                 (SYSTEM_FLAGS + 0x80)
#define FLAG_ARRIVED_AT_NAVEL_ROCK                  (SYSTEM_FLAGS + 0x81)
#define FLAG_LANDMARK_TRAINER_HILL                  (SYSTEM_FLAGS + 0x82)

#define FLAG_UNUSED_0x8E3                           (SYSTEM_FLAGS + 0x83) // Unused Flag

#define FLAG_RECEIVED_POKEDEX_FROM_BIRCH            (SYSTEM_FLAGS + 0x84)

#define FLAG_UNUSED_0x8E5                           (SYSTEM_FLAGS + 0x85) // Unused Flag
#define FLAG_UNUSED_0x8E6                           (SYSTEM_FLAGS + 0x86) // Unused Flag
#define FLAG_UNUSED_0x8E7                           (SYSTEM_FLAGS + 0x87) // Unused Flag
#define FLAG_UNUSED_0x8E8                           (SYSTEM_FLAGS + 0x88) // Unused Flag
#define FLAG_UNUSED_0x8E9                           (SYSTEM_FLAGS + 0x89) // Unused Flag
#define FLAG_UNUSED_0x8EA                           (SYSTEM_FLAGS + 0x8A) // Unused Flag
#define FLAG_UNUSED_0x8EB                           (SYSTEM_FLAGS + 0x8B) // Unused Flag
#define FLAG_UNUSED_0x8EC                           (SYSTEM_FLAGS + 0x8C) // Unused Flag
#define FLAG_UNUSED_0x8ED                           (SYSTEM_FLAGS + 0x8D) // Unused Flag
#define FLAG_UNUSED_0x8EE                           (SYSTEM_FLAGS + 0x8E) // Unused Flag
#define FLAG_UNUSED_0x8EF                           (SYSTEM_FLAGS + 0x8F) // Unused Flag
#define FLAG_UNUSED_0x8F0                           (SYSTEM_FLAGS + 0x90) // Unused Flag
#define FLAG_UNUSED_0x8F1                           (SYSTEM_FLAGS + 0x91) // Unused Flag
#define FLAG_UNUSED_0x8F2                           (SYSTEM_FLAGS + 0x92) // Unused Flag
#define FLAG_UNUSED_0x8F3                           (SYSTEM_FLAGS + 0x93) // Unused Flag
#define FLAG_UNUSED_0x8F4                           (SYSTEM_FLAGS + 0x94) // Unused Flag
#define FLAG_UNUSED_0x8F5                           (SYSTEM_FLAGS + 0x95) // Unused Flag
#define FLAG_UNUSED_0x8F6                           (SYSTEM_FLAGS + 0x96) // Unused Flag
#define FLAG_UNUSED_0x8F7                           (SYSTEM_FLAGS + 0x97) // Unused Flag
#define FLAG_UNUSED_0x8F8                           (SYSTEM_FLAGS + 0x98) // Unused Flag
#define FLAG_UNUSED_0x8F9                           (SYSTEM_FLAGS + 0x99) // Unused Flag
#define FLAG_UNUSED_0x8FA                           (SYSTEM_FLAGS + 0x9A) // Unused Flag
#define FLAG_UNUSED_0x8FB                           (SYSTEM_FLAGS + 0x9B) // Unused Flag
#define FLAG_UNUSED_0x8FC                           (SYSTEM_FLAGS + 0x9C) // Unused Flag
#define FLAG_UNUSED_0x8FD                           (SYSTEM_FLAGS + 0x9D) // Unused Flag
#define FLAG_UNUSED_0x8FE                           (SYSTEM_FLAGS + 0x9E) // Unused Flag
#define FLAG_UNUSED_0x8FF                           (SYSTEM_FLAGS + 0x9F) // Unused Flag
#define FLAG_UNUSED_0x900                           (SYSTEM_FLAGS + 0xA0) // Unused Flag
#define FLAG_UNUSED_0x901                           (SYSTEM_FLAGS + 0xA1) // Unused Flag
#define FLAG_UNUSED_0x902                           (SYSTEM_FLAGS + 0xA2) // Unused Flag
#define FLAG_UNUSED_0x903                           (SYSTEM_FLAGS + 0xA3) // Unused Flag
#define FLAG_UNUSED_0x904                           (SYSTEM_FLAGS + 0xA4) // Unused Flag
#define FLAG_UNUSED_0x905                           (SYSTEM_FLAGS + 0xA5) // Unused Flag
#define FLAG_UNUSED_0x906                           (SYSTEM_FLAGS + 0xA6) // Unused Flag
#define FLAG_UNUSED_0x907                           (SYSTEM_FLAGS + 0xA7) // Unused Flag
#define FLAG_UNUSED_0x908                           (SYSTEM_FLAGS + 0xA8) // Unused Flag
#define FLAG_UNUSED_0x909                           (SYSTEM_FLAGS + 0xA9) // Unused Flag
#define FLAG_UNUSED_0x90A                           (SYSTEM_FLAGS + 0xAA) // Unused Flag
#define FLAG_UNUSED_0x90B                           (SYSTEM_FLAGS + 0xAB) // Unused Flag
#define FLAG_UNUSED_0x90C                           (SYSTEM_FLAGS + 0xAC) // Unused Flag
#define FLAG_UNUSED_0x90D                           (SYSTEM_FLAGS + 0xAD) // Unused Flag
#define FLAG_UNUSED_0x90E                           (SYSTEM_FLAGS + 0xAE) // Unused Flag
#define FLAG_UNUSED_0x90F                           (SYSTEM_FLAGS + 0xAF) // Unused Flag
#define FLAG_UNUSED_0x910                           (SYSTEM_FLAGS + 0xB0) // Unused Flag
#define FLAG_UNUSED_0x911                           (SYSTEM_FLAGS + 0xB1) // Unused Flag
#define FLAG_UNUSED_0x912                           (SYSTEM_FLAGS + 0xB2) // Unused Flag
#define FLAG_UNUSED_0x913                           (SYSTEM_FLAGS + 0xB3) // Unused Flag
#define FLAG_UNUSED_0x914                           (SYSTEM_FLAGS + 0xB4) // Unused Flag
#define FLAG_UNUSED_0x915                           (SYSTEM_FLAGS + 0xB5) // Unused Flag
#define FLAG_UNUSED_0x916                           (SYSTEM_FLAGS + 0xB6) // Unused Flag
#define FLAG_UNUSED_0x917                           (SYSTEM_FLAGS + 0xB7) // Unused Flag
#define FLAG_UNUSED_0x918                           (SYSTEM_FLAGS + 0xB8) // Unused Flag
#define FLAG_UNUSED_0x919                           (SYSTEM_FLAGS + 0xB9) // Unused Flag
#define FLAG_UNUSED_0x91A                           (SYSTEM_FLAGS + 0xBA) // Unused Flag
#define FLAG_UNUSED_0x91B                           (SYSTEM_FLAGS + 0xBB) // Unused Flag
#define FLAG_UNUSED_0x91C                           (SYSTEM_FLAGS + 0xBC) // Unused Flag
#define FLAG_UNUSED_0x91D                           (SYSTEM_FLAGS + 0xBD) // Unused Flag
#define FLAG_UNUSED_0x91E                           (SYSTEM_FLAGS + 0xBE) // Unused Flag
#define FLAG_UNUSED_0x91F                           (SYSTEM_FLAGS + 0xBF) // Unused Flag

// Daily Flags
// These flags are cleared once per day
// The start and end are byte-aligned because the flags are cleared in byte increments
#define DAILY_FLAGS_START                           (FLAG_UNUSED_0x91F + (8 - FLAG_UNUSED_0x91F % 8))
#define FLAG_UNUSED_0x920                           (DAILY_FLAGS_START + 0x0)  // Unused Flag
#define FLAG_DAILY_CONTEST_LOBBY_RECEIVED_BERRY     (DAILY_FLAGS_START + 0x1)
#define FLAG_DAILY_SECRET_BASE                      (DAILY_FLAGS_START + 0x2)
#define FLAG_UNUSED_0x923                           (DAILY_FLAGS_START + 0x3)  // Unused Flag
#define FLAG_UNUSED_0x924                           (DAILY_FLAGS_START + 0x4)  // Unused Flag
#define FLAG_UNUSED_0x925                           (DAILY_FLAGS_START + 0x5)  // Unused Flag
#define FLAG_UNUSED_0x926                           (DAILY_FLAGS_START + 0x6)  // Unused Flag
#define FLAG_UNUSED_0x927                           (DAILY_FLAGS_START + 0x7)  // Unused Flag
#define FLAG_UNUSED_0x928                           (DAILY_FLAGS_START + 0x8)  // Unused Flag
#define FLAG_UNUSED_0x929                           (DAILY_FLAGS_START + 0x9)  // Unused Flag
#define FLAG_DAILY_PICKED_LOTO_TICKET               (DAILY_FLAGS_START + 0xA)
#define FLAG_DAILY_ROUTE_114_RECEIVED_BERRY         (DAILY_FLAGS_START + 0xB)
#define FLAG_DAILY_ROUTE_111_RECEIVED_BERRY         (DAILY_FLAGS_START + 0xC)
#define FLAG_DAILY_BERRY_MASTER_RECEIVED_BERRY      (DAILY_FLAGS_START + 0xD)
#define FLAG_DAILY_ROUTE_120_RECEIVED_BERRY         (DAILY_FLAGS_START + 0xE)
#define FLAG_DAILY_LILYCOVE_RECEIVED_BERRY          (DAILY_FLAGS_START + 0xF)
#define FLAG_DAILY_FLOWER_SHOP_RECEIVED_BERRY       (DAILY_FLAGS_START + 0x10)
#define FLAG_DAILY_BERRY_MASTERS_WIFE               (DAILY_FLAGS_START + 0x11)
#define FLAG_DAILY_SOOTOPOLIS_RECEIVED_BERRY        (DAILY_FLAGS_START + 0x12)
#define FLAG_UNUSED_0x933                           (DAILY_FLAGS_START + 0x13) // Unused Flag
#define FLAG_DAILY_APPRENTICE_LEAVES                (DAILY_FLAGS_START + 0x14)

#define FLAG_UNUSED_0x935                           (DAILY_FLAGS_START + 0x15) // Unused Flag
#define FLAG_UNUSED_0x936                           (DAILY_FLAGS_START + 0x16) // Unused Flag
#define FLAG_UNUSED_0x937                           (DAILY_FLAGS_START + 0x17) // Unused Flag
#define FLAG_UNUSED_0x938                           (DAILY_FLAGS_START + 0x18) // Unused Flag
#define FLAG_UNUSED_0x939                           (DAILY_FLAGS_START + 0x19) // Unused Flag
#define FLAG_UNUSED_0x93A                           (DAILY_FLAGS_START + 0x1A) // Unused Flag
#define FLAG_UNUSED_0x93B                           (DAILY_FLAGS_START + 0x1B) // Unused Flag
#define FLAG_UNUSED_0x93C                           (DAILY_FLAGS_START + 0x1C) // Unused Flag
#define FLAG_UNUSED_0x93D                           (DAILY_FLAGS_START + 0x1D) // Unused Flag
#define FLAG_UNUSED_0x93E                           (DAILY_FLAGS_START + 0x1E) // Unused Flag
#define FLAG_UNUSED_0x93F                           (DAILY_FLAGS_START + 0x1F) // Unused Flag
#define FLAG_UNUSED_0x940                           (DAILY_FLAGS_START + 0x20) // Unused Flag
#define FLAG_UNUSED_0x941                           (DAILY_FLAGS_START + 0x21) // Unused Flag
#define FLAG_UNUSED_0x942                           (DAILY_FLAGS_START + 0x22) // Unused Flag
#define FLAG_UNUSED_0x943                           (DAILY_FLAGS_START + 0x23) // Unused Flag
#define FLAG_UNUSED_0x944                           (DAILY_FLAGS_START + 0x24) // Unused Flag
#define FLAG_UNUSED_0x945                           (DAILY_FLAGS_START + 0x25) // Unused Flag
#define FLAG_UNUSED_0x946                           (DAILY_FLAGS_START + 0x26) // Unused Flag
#define FLAG_UNUSED_0x947                           (DAILY_FLAGS_START + 0x27) // Unused Flag
#define FLAG_UNUSED_0x948                           (DAILY_FLAGS_START + 0x28) // Unused Flag
#define FLAG_UNUSED_0x949                           (DAILY_FLAGS_START + 0x29) // Unused Flag
#define FLAG_UNUSED_0x94A                           (DAILY_FLAGS_START + 0x2A) // Unused Flag
#define FLAG_UNUSED_0x94B                           (DAILY_FLAGS_START + 0x2B) // Unused Flag
#define FLAG_UNUSED_0x94C                           (DAILY_FLAGS_START + 0x2C) // Unused Flag
#define FLAG_UNUSED_0x94D                           (DAILY_FLAGS_START + 0x2D) // Unused Flag
#define FLAG_UNUSED_0x94E                           (DAILY_FLAGS_START + 0x2E) // Unused Flag
#define FLAG_UNUSED_0x94F                           (DAILY_FLAGS_START + 0x2F) // Unused Flag
#define FLAG_UNUSED_0x950                           (DAILY_FLAGS_START + 0x30) // Unused Flag
#define FLAG_UNUSED_0x951                           (DAILY_FLAGS_START + 0x31) // Unused Flag
#define FLAG_UNUSED_0x952                           (DAILY_FLAGS_START + 0x32) // Unused Flag
#define FLAG_UNUSED_0x953                           (DAILY_FLAGS_START + 0x33) // Unused Flag
#define FLAG_UNUSED_0x954                           (DAILY_FLAGS_START + 0x34) // Unused Flag
#define FLAG_UNUSED_0x955                           (DAILY_FLAGS_START + 0x35) // Unused Flag
#define FLAG_UNUSED_0x956                           (DAILY_FLAGS_START + 0x36) // Unused Flag
#define FLAG_UNUSED_0x957                           (DAILY_FLAGS_START + 0x37) // Unused Flag
#define FLAG_UNUSED_0x958                           (DAILY_FLAGS_START + 0x38) // Unused Flag
#define FLAG_UNUSED_0x959                           (DAILY_FLAGS_START + 0x39) // Unused Flag
#define FLAG_UNUSED_0x95A                           (DAILY_FLAGS_START + 0x3A) // Unused Flag
#define FLAG_UNUSED_0x95B                           (DAILY_FLAGS_START + 0x3B) // Unused Flag
#define FLAG_UNUSED_0x95C                           (DAILY_FLAGS_START + 0x3C) // Unused Flag
#define FLAG_UNUSED_0x95D                           (DAILY_FLAGS_START + 0x3D) // Unused Flag
#define FLAG_UNUSED_0x95E                           (DAILY_FLAGS_START + 0x3E) // Unused Flag
#define FLAG_UNUSED_0x95F                           (DAILY_FLAGS_START + 0x3F) // Unused Flag
#define DAILY_FLAGS_END                             (FLAG_UNUSED_0x95F + (7 - FLAG_UNUSED_0x95F % 8))
#define NUM_DAILY_FLAGS                             (DAILY_FLAGS_END - DAILY_FLAGS_START + 1)

#define FLAGS_COUNT (DAILY_FLAGS_END + 1)

// Special Flags (Stored in EWRAM (sSpecialFlags), not in the SaveBlock)
#define SPECIAL_FLAGS_START                     0x4000
#define FLAG_HIDE_MAP_NAME_POPUP                (SPECIAL_FLAGS_START + 0x0)
#define FLAG_DONT_TRANSITION_MUSIC              (SPECIAL_FLAGS_START + 0x1)
#define FLAG_ENABLE_MULTI_CORRIDOR_DOOR         (SPECIAL_FLAGS_START + 0x2)
#define FLAG_UNUSED_0x4003                      (SPECIAL_FLAGS_START + 0x3) // Unused Flag
#define FLAG_STORING_ITEMS_IN_PYRAMID_BAG       (SPECIAL_FLAGS_START + 0x4)
// FLAG_SPECIAL_FLAG_0x4005 - 0x407F also exist and are unused
#define SPECIAL_FLAGS_END                       (SPECIAL_FLAGS_START + 0x7F)
#define NUM_SPECIAL_FLAGS                       (SPECIAL_FLAGS_END - SPECIAL_FLAGS_START + 1)

// Temp flag aliases
#define FLAG_TEMP_SKIP_GABBY_INTERVIEW          FLAG_TEMP_1
#define FLAG_TEMP_REGICE_PUZZLE_STARTED         FLAG_TEMP_2
#define FLAG_TEMP_REGICE_PUZZLE_FAILED          FLAG_TEMP_3
#define FLAG_TEMP_HIDE_MIRAGE_ISLAND_BERRY_TREE FLAG_TEMP_11

#endif // GUARD_CONSTANTS_FLAGS_H
