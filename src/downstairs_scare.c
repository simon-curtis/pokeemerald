#include "global.h"
#include "data.h"
#include "decompress.h"
#include "gpu_regs.h"
#include "main.h"
#include "malloc.h"
#include "overworld.h"
#include "pokemon.h"
#include "scanline_effect.h"
#include "sound.h"
#include "constants/species.h"

static EWRAM_DATA u16 sScareFrame = 0;

// Magnify the existing Gengar face; no new sprite or persistent party data.
static void CB2_DownstairsScare(void)
{
    if (sScareFrame == 0)
    {
        u8 *tiles = AllocZeroed(0x2000);
        u16 palette[16];
        u16 x, y;
        if (tiles == NULL)
        {
            SetMainCallback2(CB2_ReturnToFieldContinueScriptPlayMapMusic);
            return;
        }
        SetVBlankCallback(NULL);
        SetHBlankCallback(NULL);
        ScanlineEffect_Stop();
        SetGpuReg(REG_OFFSET_DISPCNT, DISPCNT_FORCED_BLANK);
        LZ77UnCompWram(gMonFrontPicTable[SPECIES_GENGAR].data, tiles);
        LZ77UnCompWram(GetMonSpritePalFromSpeciesAndPersonality(SPECIES_GENGAR, 0, 0), palette);
        // The eyes and grin occupy the middle of the existing 64x64 sprite.
        for (y = 0; y < DISPLAY_HEIGHT; y++)
        {
            for (x = 0; x < DISPLAY_WIDTH; x++)
            {
                u16 sx = 8 + x * 48 / DISPLAY_WIDTH;
                u16 sy = 16 + y * 32 / DISPLAY_HEIGHT;
                u16 offset = ((sy / 8) * 8 + sx / 8) * 32 + (sy % 8) * 4 + (sx % 8) / 2;
                u8 color = (tiles[offset] >> ((sx & 1) * 4)) & 15;
                ((vu16 *)VRAM)[y * DISPLAY_WIDTH + x] = color ? palette[color] : 0;
            }
        }
        Free(tiles);
        SetGpuReg(REG_OFFSET_BLDCNT, 0);
        SetGpuReg(REG_OFFSET_BG2PA, 256);
        SetGpuReg(REG_OFFSET_BG2PB, 0);
        SetGpuReg(REG_OFFSET_BG2PC, 0);
        SetGpuReg(REG_OFFSET_BG2PD, 256);
        SetGpuReg(REG_OFFSET_BG2X_L, 0);
        SetGpuReg(REG_OFFSET_BG2X_H, 0);
        SetGpuReg(REG_OFFSET_BG2Y_L, 0);
        SetGpuReg(REG_OFFSET_BG2Y_H, 0);
        SetGpuReg(REG_OFFSET_DISPCNT, DISPCNT_MODE_3 | DISPCNT_BG2_ON);
        PlayCry_Normal(SPECIES_GENGAR, 0);
    }
    else if (sScareFrame >= 50)
    {
        SetGpuReg(REG_OFFSET_DISPCNT, DISPCNT_FORCED_BLANK);
        SetMainCallback2(CB2_ReturnToFieldContinueScriptPlayMapMusic);
    }
    sScareFrame++;
}

void DownstairsDemonScare(void)
{
    sScareFrame = 0;
    SetMainCallback2(CB2_DownstairsScare);
}
