MagmaHideout_1F_MapScripts::
	map_script MAP_SCRIPT_ON_TRANSITION, MagmaHideout_1F_OnTransition
	.byte 0

MagmaHideout_1F_OnTransition:
	setvar VAR_JAGGED_PASS_ASH_WEATHER, 0
	end

MagmaHideout_1F_EventScript_Grunt1::
	trainerbattle_single TRAINER_GRUNT_MAGMA_HIDEOUT_1, MagmaHideout_1F_Text_Grunt1Intro, MagmaHideout_1F_Text_Grunt1Defeat
	msgbox MagmaHideout_1F_Text_Grunt1PostBattle, MSGBOX_AUTOCLOSE
	end

MagmaHideout_1F_EventScript_Grunt2::
	trainerbattle_single TRAINER_GRUNT_MAGMA_HIDEOUT_2, MagmaHideout_1F_Text_Grunt2Intro, MagmaHideout_1F_Text_Grunt2Defeat
	msgbox MagmaHideout_1F_Text_Grunt2PostBattle, MSGBOX_AUTOCLOSE
	end

MagmaHideout_1F_Text_Grunt1Intro:
	.string "I'm guarding this corner.\pIt's been ninety degrees all day. MAXIE\nwants it hotter.$"

MagmaHideout_1F_Text_Grunt1Defeat:
	.string "Still ninety.$"

MagmaHideout_1F_Text_Grunt1PostBattle:
	.string "I tried turning round.\pOther side's two hundred and seventy.\nI'm standing there now.$"

MagmaHideout_1F_Text_Grunt2Intro:
	.string "We dug down until the ground had a face.\pMAXIE says that's the one we're after.$"

MagmaHideout_1F_Text_Grunt2Defeat:
	.string "It had bigger teeth than you.$"

MagmaHideout_1F_Text_Grunt2PostBattle:
	.string "GROUDON. That's what's down there.\pWe thought its tail was a pipe.\nSomeone's plumbed a sink into it.$"

