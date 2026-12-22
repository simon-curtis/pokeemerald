RustboroCity_Gym_MapScripts::
	.byte 0

RustboroCity_Gym_EventScript_Roxanne::
	trainerbattle_single TRAINER_ROXANNE_1, RustboroCity_Gym_Text_RoxanneIntro, RustboroCity_Gym_Text_RoxanneDefeat, RustboroCity_Gym_EventScript_RoxanneDefeated, NO_MUSIC
	specialvar VAR_RESULT, ShouldTryRematchBattle
	goto_if_eq VAR_RESULT, TRUE, RustboroCity_Gym_EventScript_RoxanneRematch
	goto_if_unset FLAG_RECEIVED_TM_ROCK_TOMB, RustboroCity_Gym_EventScript_GiveRockTomb
	msgbox RustboroCity_Gym_Text_RoxannePostBattle, MSGBOX_DEFAULT
	release
	end

RustboroCity_Gym_EventScript_RoxanneDefeated::
	message RustboroCity_Gym_Text_ReceivedStoneBadge
	waitmessage
	call Common_EventScript_PlayGymBadgeFanfare
	msgbox RustboroCity_Gym_Text_StoneBadgeInfoTakeThis, MSGBOX_DEFAULT
	setflag FLAG_DEFEATED_RUSTBORO_GYM
	setflag FLAG_BADGE01_GET
	setvar VAR_RUSTBORO_CITY_STATE, 1
	addvar VAR_PETALBURG_GYM_STATE, 1
	setvar VAR_0x8008, 1
	call Common_EventScript_SetGymTrainers
	call_if_eq VAR_PETALBURG_GYM_STATE, 6, Common_EventScript_ReadyPetalburgGymForBattle
	goto RustboroCity_Gym_EventScript_GiveRockTomb
	end

RustboroCity_Gym_EventScript_GiveRockTomb::
	giveitem ITEM_TM_ROCK_TOMB
	goto_if_eq VAR_RESULT, FALSE, Common_EventScript_ShowBagIsFull
	setflag FLAG_RECEIVED_TM_ROCK_TOMB
	msgbox RustboroCity_Gym_Text_ExplainRockTomb, MSGBOX_DEFAULT
	release
	end

RustboroCity_Gym_EventScript_RoxanneRematch::
	trainerbattle_rematch_double TRAINER_ROXANNE_1, RustboroCity_Gym_Text_RoxannePreRematch, RustboroCity_Gym_Text_RoxanneRematchDefeat, RustboroCity_Gym_Text_RoxanneRematchNeedTwoMons
	msgbox RustboroCity_Gym_Text_RoxannePostRematch, MSGBOX_AUTOCLOSE
	end

RustboroCity_Gym_EventScript_Josh::
	trainerbattle_single TRAINER_JOSH, RustboroCity_Gym_Text_JoshIntro, RustboroCity_Gym_Text_JoshDefeat
	msgbox RustboroCity_Gym_Text_JoshPostBattle, MSGBOX_AUTOCLOSE
	end

RustboroCity_Gym_EventScript_Tommy::
	trainerbattle_single TRAINER_TOMMY, RustboroCity_Gym_Text_TommyIntro, RustboroCity_Gym_Text_TommyDefeat
	msgbox RustboroCity_Gym_Text_TommyPostBattle, MSGBOX_AUTOCLOSE
	end

RustboroCity_Gym_EventScript_Marc::
	trainerbattle_single TRAINER_MARC, RustboroCity_Gym_Text_MarcIntro, RustboroCity_Gym_Text_MarcDefeat
	msgbox RustboroCity_Gym_Text_MarcPostBattle, MSGBOX_AUTOCLOSE
	end

RustboroCity_Gym_EventScript_GymGuide::
	lock
	faceplayer
	goto_if_set FLAG_DEFEATED_RUSTBORO_GYM, RustboroCity_Gym_EventScript_GymGuidePostVictory
	msgbox RustboroCity_Gym_Text_GymGuideAdvice, MSGBOX_DEFAULT
	release
	end

RustboroCity_Gym_EventScript_GymGuidePostVictory::
	msgbox RustboroCity_Gym_Text_GymGuidePostVictory, MSGBOX_DEFAULT
	release
	end

RustboroCity_Gym_EventScript_LeftGymStatue::
	lockall
	goto_if_set FLAG_BADGE01_GET, RustboroCity_Gym_EventScript_GymStatueCertified
	goto RustboroCity_Gym_EventScript_GymStatue
	end

RustboroCity_Gym_EventScript_RightGymStatue::
	lockall
	goto_if_set FLAG_BADGE01_GET, RustboroCity_Gym_EventScript_GymStatueCertified
	goto RustboroCity_Gym_EventScript_GymStatue
	end

RustboroCity_Gym_EventScript_GymStatueCertified::
	msgbox RustboroCity_Gym_Text_GymStatueCertified, MSGBOX_DEFAULT
	releaseall
	end

RustboroCity_Gym_EventScript_GymStatue::
	msgbox RustboroCity_Gym_Text_GymStatue, MSGBOX_DEFAULT
	releaseall
	end

RustboroCity_Gym_EventScript_RegisterRoxanne::
	lockall
	pokenavcall RustboroCity_Gym_Text_RoxanneRegisterCall
	waitmessage
	delay 30
	playfanfare MUS_REGISTER_MATCH_CALL
	msgbox RustboroCity_Gym_Text_RegisteredRoxanne, MSGBOX_DEFAULT
	waitfanfare
	closemessage
	delay 30
	setflag FLAG_ENABLE_ROXANNE_MATCH_CALL
	clearflag FLAG_ENABLE_ROXANNE_FIRST_CALL
	releaseall
	end

RustboroCity_Gym_Text_GymGuideAdvice:
	.string "ROXANNE uses ROCK types. WATER and\nGRASS moves work well against them.\pIf you brought bugs, you'll have to put\nsome effort in.\pI brought a chair. I've been undefeated\nfor years.$"

RustboroCity_Gym_Text_GymGuidePostVictory:
	.string "Your STONE BADGE is on your TRAINER\nCARD now.\pI watched the whole thing. My chair is\nsoaking.$"

RustboroCity_Gym_Text_JoshIntro:
	.string "I used to work in gravel.\pThis is the same thing with eye contact.$"

RustboroCity_Gym_Text_JoshDefeat:
	.string "That's going in the incident book.$"

RustboroCity_Gym_Text_JoshPostBattle:
	.string "A rock only looks still because you're\nmoving at the same speed.$"

RustboroCity_Gym_Text_TommyIntro:
	.string "ROXANNE says I can have a bigger rock\nwhen I stop swallowing these.$"

RustboroCity_Gym_Text_TommyDefeat:
	.string "I can taste the floor.$"

RustboroCity_Gym_Text_TommyPostBattle:
	.string "There's a quartz in me somewhere.\pIt affects the radio.$"

RustboroCity_Gym_Text_MarcIntro:
	.string "Please stand back. This one's\nload-bearing.$"

RustboroCity_Gym_Text_MarcDefeat:
	.string "Something upstairs has moved.$"

RustboroCity_Gym_Text_MarcPostBattle:
	.string "We don't have an upstairs.\pThat's what worries me.$"

RustboroCity_Gym_Text_RoxanneIntro:
	.string "ROXANNE: Hello. Wipe your feet. The\nrocks have just been cleaned.\pI'm studying whether stones feel pain.\pWe'll start with yours.$"

RustboroCity_Gym_Text_RoxanneDefeat:
	.string "ROXANNE: Right.\pI'm going to put that down as yes.\pTake the STONE BADGE.$"

RustboroCity_Gym_Text_ReceivedStoneBadge:
	.string "{PLAYER} received the STONE BADGE\n"
	.string "from ROXANNE.$"

RustboroCity_Gym_Text_StoneBadgeInfoTakeThis:
	.string "The STONE BADGE boosts ATTACK and lets\nyou use CUT outside battle.\pYou can cut small trees once you have\nthe HM.\pTake this TM as well. It's been under a\nrock.$"

RustboroCity_Gym_Text_ExplainRockTomb:
	.string "TM39 contains ROCK TOMB. It damages\nthe target and lowers its SPEED.\pThe TM can only be used once.\pDon't open it near a conservatory.$"

RustboroCity_Gym_Text_RoxannePostBattle:
	.string "Try the other GYMS.\pI'm going to tell these rocks what\nhappened. They don't listen during work.$"

RustboroCity_Gym_Text_GymStatue:
	.string "RUSTBORO CITY POKéMON GYM$"

RustboroCity_Gym_Text_GymStatueCertified:
	.string "RUSTBORO CITY POKéMON GYM\p"
	.string "ROXANNE'S CERTIFIED TRAINERS:\n"
	.string "{PLAYER}$"

RustboroCity_Gym_Text_RoxanneRegisterCall:
	.string "ROXANNE: {PLAYER}? BRAWLY gave me your\nnumber.\pI've got different rocks now. The old\nones were taking it personally.\pCome back for a rematch when we're\nready.\pOne of them's ringing. I'll have to go.$"

RustboroCity_Gym_Text_RegisteredRoxanne:
	.string "Registered GYM LEADER ROXANNE\n"
	.string "in the POKéNAV.$"

RustboroCity_Gym_Text_RoxannePreRematch:
	.string "ROXANNE: These have been outside.\pThey're much worse now.$"

RustboroCity_Gym_Text_RoxanneRematchDefeat:
	.string "They've remembered you.$"

RustboroCity_Gym_Text_RoxannePostRematch:
	.string "I'm putting them in separate drawers\ntonight.$"

RustboroCity_Gym_Text_RoxanneRematchNeedTwoMons:
	.string "ROXANNE: Bring at least two POKéMON for\nthis battle.\pThe rocks have paired off. I can't split\nthem up now.$"
