#include "global.h"
#include "battle.h"
#include "battle_main.h"
#include "battle_qol.h"
#include "data.h"
#include "constants/abilities.h"
#include "constants/moves.h"
#include "constants/battle_move_effects.h"

static bool8 QolWeatherActive(void)
{
    u8 i;
    for (i = 0; i < gBattlersCount; i++)
        if (!(gAbsentBattlerFlags & (1 << i)) && gBattleMons[i].hp
            && (gBattleMons[i].ability == ABILITY_CLOUD_NINE || gBattleMons[i].ability == ABILITY_AIR_LOCK))
            return FALSE;
    return TRUE;
}

static u8 HiddenPowerBits(u8 battler, u8 shift)
{
    struct BattlePokemon *mon = &gBattleMons[battler];
    return ((mon->hpIV >> shift) & 1) | (((mon->attackIV >> shift) & 1) << 1)
        | (((mon->defenseIV >> shift) & 1) << 2) | (((mon->speedIV >> shift) & 1) << 3)
        | (((mon->spAttackIV >> shift) & 1) << 4) | (((mon->spDefenseIV >> shift) & 1) << 5);
}

u8 QolMoveType(u16 move, u8 battler)
{
    if (move == MOVE_HIDDEN_POWER)
    {
        u8 type = 15 * HiddenPowerBits(battler, 0) / 63 + 1;
        if (type >= TYPE_MYSTERY)
            type++;
        return type;
    }
    if (move == MOVE_WEATHER_BALL && QolWeatherActive())
    {
        if (gBattleWeather & B_WEATHER_RAIN) return TYPE_WATER;
        if (gBattleWeather & B_WEATHER_SANDSTORM) return TYPE_ROCK;
        if (gBattleWeather & B_WEATHER_SUN) return TYPE_FIRE;
        if (gBattleWeather & B_WEATHER_HAIL) return TYPE_ICE;
    }
    return gBattleMoves[move].type;
}

u16 QolMovePower(u16 move, u8 battler)
{
    if (move == MOVE_HIDDEN_POWER)
        return 40 * HiddenPowerBits(battler, 1) / 63 + 30;
    if (move == MOVE_WEATHER_BALL && QolWeatherActive() && (gBattleWeather & B_WEATHER_ANY))
        return 100;
    return gBattleMoves[move].power;
}

u8 QolTypeMatchup(u16 move, u8 attacker, u8 defender)
{
    u16 i;
    u8 multiplier = 4;
    u8 type = QolMoveType(move, attacker);
    if (move == MOVE_STRUGGLE)
        return 4;
    for (i = 0; TYPE_EFFECT_ATK_TYPE(i) != TYPE_ENDTABLE; i += 3)
    {
        if (TYPE_EFFECT_ATK_TYPE(i) == TYPE_FORESIGHT)
        {
            if (gBattleMons[defender].status2 & STATUS2_FORESIGHT)
                break;
            continue;
        }
        if (TYPE_EFFECT_ATK_TYPE(i) == type)
        {
            if (TYPE_EFFECT_DEF_TYPE(i) == gBattleMons[defender].types[0])
                multiplier = multiplier * TYPE_EFFECT_MULTIPLIER(i) / 10;
            if (gBattleMons[defender].types[1] != gBattleMons[defender].types[0]
                && TYPE_EFFECT_DEF_TYPE(i) == gBattleMons[defender].types[1])
                multiplier = multiplier * TYPE_EFFECT_MULTIPLIER(i) / 10;
        }
    }
    if ((type == TYPE_GROUND && gBattleMons[defender].ability == ABILITY_LEVITATE)
        || (type == TYPE_WATER && gBattleMons[defender].ability == ABILITY_WATER_ABSORB)
        || (type == TYPE_ELECTRIC && gBattleMons[defender].ability == ABILITY_VOLT_ABSORB)
        || (type == TYPE_FIRE && gBattleMons[defender].ability == ABILITY_FLASH_FIRE
            && !(gBattleMons[defender].status1 & STATUS1_FREEZE))
        || (gBattleMons[defender].ability == ABILITY_WONDER_GUARD && multiplier <= 4)
        || (gBattleMons[defender].ability == ABILITY_SOUNDPROOF
            && (move == MOVE_SNORE || move == MOVE_UPROAR || move == MOVE_HYPER_VOICE)))
        return 0;
    // Fixed-damage moves bypass resistance/weakness but still respect immunity.
    switch (gBattleMoves[move].effect)
    {
    case EFFECT_OHKO:
    case EFFECT_SUPER_FANG:
    case EFFECT_DRAGON_RAGE:
    case EFFECT_LEVEL_DAMAGE:
    case EFFECT_PSYWAVE:
    case EFFECT_SONICBOOM:
    case EFFECT_ENDEAVOR:
        return multiplier ? 4 : 0;
    }
    return multiplier;
}
