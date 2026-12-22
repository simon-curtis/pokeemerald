#ifndef GUARD_BATTLE_QOL_H
#define GUARD_BATTLE_QOL_H
u8 QolMoveType(u16 move, u8 battler);
u16 QolMovePower(u16 move, u8 battler);
// Type/ability multiplier in quarters (0,1,2,4,8,16), not a damage prediction.
u8 QolTypeMatchup(u16 move, u8 attacker, u8 defender);
#endif
