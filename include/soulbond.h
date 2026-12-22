#ifndef GUARD_SOULBOND_H
#define GUARD_SOULBOND_H
struct Pokemon;
struct BoxPokemon;
void SoulbondFormatDeathNotice(u8 *dest, struct BoxPokemon *mon, bool8 paged);
enum SoulbondCatchRule { SOULBOND_CATCH_ALLOWED, SOULBOND_WRONG_SPECIES, SOULBOND_AREA_CAUGHT };
extern const u8 gText_SoulbondWrongSpecies[];
extern const u8 gText_SoulbondAreaCaught[];
bool8 SoulbondIsTrackedWildBattle(void);
u8 SoulbondCheckCatch(struct Pokemon *mon);
void SoulbondRecordEncounter(void);
void SoulbondRecordCatch(struct Pokemon *mon);
void SoulbondRecordVisit(void);
u16 SoulbondApplyLinkedDeaths(const u8 *areas, u16 *lastArea);
void SoulbondOpen(void);
bool8 SoulbondMenuInput(void);
#endif
