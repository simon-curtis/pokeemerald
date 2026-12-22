AquaHideout_B2F_MapScripts::
	map_script MAP_SCRIPT_ON_TRANSITION, AquaHideout_B2F_OnTransition
	.byte 0

AquaHideout_B2F_OnTransition:
	call_if_set FLAG_TEAM_AQUA_ESCAPED_IN_SUBMARINE, AquaHideout_B2F_EventScript_PreventMattNoticing
	end

AquaHideout_B2F_EventScript_PreventMattNoticing::
	setvar VAR_TEMP_1, 1
	return

AquaHideout_B2F_EventScript_MattNoticePlayer::
	lockall
	setvar VAR_0x8008, LOCALID_AQUA_HIDEOUT_MATT
	playse SE_PIN
	applywaitmovement VAR_0x8008, Common_Movement_ExclamationMark
	applywaitmovement VAR_0x8008, Common_Movement_FacePlayer
	setvar VAR_TEMP_1, 1
	releaseall
	end

AquaHideout_B2F_EventScript_Matt::
	trainerbattle_single TRAINER_MATT, AquaHideout_B2F_Text_MattIntro, AquaHideout_B2F_Text_MattDefeat, AquaHideout_B2F_EventScript_SubmarineEscape
	msgbox AquaHideout_B2F_Text_MattPostBattle, MSGBOX_DEFAULT
	release
	end

AquaHideout_B2F_EventScript_SubmarineEscape::
	setvar VAR_0x8008, LOCALID_AQUA_HIDEOUT_MATT
	setvar VAR_0x8009, LOCALID_AQUA_HIDEOUT_SUBMARINE
	applywaitmovement VAR_0x8008, Common_Movement_WalkInPlaceFasterLeft
	delay 20
	applywaitmovement VAR_0x8008, Common_Movement_FacePlayer
	msgbox AquaHideout_B2F_Text_OurBossGotThroughHisPreparations, MSGBOX_DEFAULT
	closemessage
	applymovement VAR_0x8008, Common_Movement_WalkInPlaceFasterLeft
	applymovement VAR_0x8009, AquaHideout_B2F_Movement_SumbarineDepartLeft
	waitmovement 0
	removeobject VAR_0x8009
	delay 20
	applywaitmovement VAR_0x8008, Common_Movement_FacePlayer
	msgbox AquaHideout_B2F_Text_MattPostBattle, MSGBOX_DEFAULT
	setflag FLAG_TEAM_AQUA_ESCAPED_IN_SUBMARINE
	setflag FLAG_HIDE_LILYCOVE_CITY_AQUA_GRUNTS
	release
	end

AquaHideout_B2F_Movement_SumbarineDepartLeft:
	walk_left
	walk_left
	walk_left
	walk_left
	step_end

@ Unused
AquaHideout_B2F_Movement_SumbarineDepartRight:
	walk_right
	walk_right
	walk_right
	walk_right
	step_end

AquaHideout_B2F_EventScript_Grunt4::
	trainerbattle_single TRAINER_GRUNT_AQUA_HIDEOUT_4, AquaHideout_B2F_Text_Grunt4Intro, AquaHideout_B2F_Text_Grunt4Defeat, AquaHideout_B2F_EventScript_Grunt4Defeated
	msgbox AquaHideout_B2F_Text_Grunt4PostBattle, MSGBOX_AUTOCLOSE
	end

AquaHideout_B2F_EventScript_Grunt4Defeated::
	msgbox AquaHideout_B2F_Text_Grunt4PostBattle, MSGBOX_DEFAULT
	release
	end

AquaHideout_B2F_EventScript_Grunt6::
	trainerbattle_single TRAINER_GRUNT_AQUA_HIDEOUT_6, AquaHideout_B2F_Text_Grunt6Intro, AquaHideout_B2F_Text_Grunt6Defeat
	msgbox AquaHideout_B2F_Text_Grunt6PostBattle, MSGBOX_AUTOCLOSE
	end

AquaHideout_B2F_EventScript_Grunt8::
	trainerbattle_single TRAINER_GRUNT_AQUA_HIDEOUT_8, AquaHideout_B2F_Text_Grunt8Intro, AquaHideout_B2F_Text_Grunt8Defeat
	msgbox AquaHideout_B2F_Text_Grunt8PostBattle, MSGBOX_AUTOCLOSE
	end

AquaHideout_B2F_Text_MattIntro:
	.string "MATT: You're early.\pARCHIE's still trying to get a carpet\ninto the submarine.\pI'll battle you until he's finished. He's\nfolding it lengthways. This could take a\pwhile.$"

AquaHideout_B2F_Text_MattDefeat:
	.string "I can still hear folding.$"

AquaHideout_B2F_Text_OurBossGotThroughHisPreparations:
	.string "MATT: There. Hatch shut.\pHe's left one corner sticking out. It'll\nhave to follow behind.$"

AquaHideout_B2F_Text_MattPostBattle:
	.string "MATT: He's gone to a cavern under ROUTE\n128. East of here, then south past\pMOSSDEEP.\pYou'll need DIVE to follow.\pIf you find the carpet, don't pull. It's\nattached to the chair he's sitting on.$"

AquaHideout_B2F_Text_Grunt4Intro:
	.string "I've been waiting so long my POKéMON's\nforgotten why it's angry.$"

AquaHideout_B2F_Text_Grunt4Defeat:
	.string "It's remembered.$"

AquaHideout_B2F_Text_Grunt4PostBattle:
	.string "I think I've delayed you enough.\pThat was the job. Nobody said I had to\nenjoy it.$"

AquaHideout_B2F_Text_Grunt6Intro:
	.string "These warp panels confuse intruders.\pThey confuse staff too, but we get paid\nfor that.$"

AquaHideout_B2F_Text_Grunt6Defeat:
	.string "I'm going to the break room.\pOr possibly outside.$"

AquaHideout_B2F_Text_Grunt6PostBattle:
	.string "There's a MASTER BALL in this hideout.\pI was guarding it. Then I stood on\nsomething.$"

AquaHideout_B2F_Text_Grunt8Intro:
	.string "My first week here was all warp training.\pI've been here three years. Still my\nfirst week.$"

AquaHideout_B2F_Text_Grunt8Defeat:
	.string "That might have been Wednesday.$"

AquaHideout_B2F_Text_Grunt8PostBattle:
	.string "If you see me again, ask what day it is.\pDon't tell me. Ask.$"
