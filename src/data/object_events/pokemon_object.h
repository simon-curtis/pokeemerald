// The picture of a Pokémon holds six frames: south, north and west, standing and then mid-step. East is west, flipped.
#define POKEMON_OBJECT(name, graphicsId, pixels, tiles)                           \
static const struct SpriteFrameImage sPicTable_Mon##name[] = {                    \
    overworld_frame(gObjectEventPic_Mon##name, tiles, tiles, 0),                  \
    overworld_frame(gObjectEventPic_Mon##name, tiles, tiles, 1),                  \
    overworld_frame(gObjectEventPic_Mon##name, tiles, tiles, 2),                  \
    overworld_frame(gObjectEventPic_Mon##name, tiles, tiles, 3),                  \
    overworld_frame(gObjectEventPic_Mon##name, tiles, tiles, 3),                  \
    overworld_frame(gObjectEventPic_Mon##name, tiles, tiles, 4),                  \
    overworld_frame(gObjectEventPic_Mon##name, tiles, tiles, 4),                  \
    overworld_frame(gObjectEventPic_Mon##name, tiles, tiles, 5),                  \
    overworld_frame(gObjectEventPic_Mon##name, tiles, tiles, 5),                  \
};                                                                                \
static const struct ObjectEventGraphicsInfo gObjectEventGraphicsInfo_Mon##name = { \
    .tileTag = TAG_NONE,                                                          \
    .paletteTag = OBJ_EVENT_PAL_TAG_MONS + graphicsId - OBJ_EVENT_GFX_MONS,       \
    .reflectionPaletteTag = OBJ_EVENT_PAL_TAG_NONE,                               \
    .size = pixels * pixels / 2,                                                  \
    .width = pixels,                                                              \
    .height = pixels,                                                             \
    .paletteSlot = PALSLOT_NPC_SPECIAL,                                           \
    .shadowSize = SHADOW_SIZE_M,                                                  \
    .inanimate = FALSE,                                                           \
    .disableReflectionPaletteLoad = FALSE,                                        \
    .tracks = TRACKS_FOOT,                                                        \
    .oam = &gObjectEventBaseOam_##pixels##x##pixels,                              \
    .subspriteTables = sOamTables_##pixels##x##pixels,                            \
    .anims = sAnimTable_Standard,                                                 \
    .images = sPicTable_Mon##name,                                                \
    .affineAnims = gDummySpriteAffineAnimTable,                                   \
};
