MagmaHideout_3F_2R_MapScripts::
	.byte 0

MagmaHideout_3F_2R_EventScript_Grunt10::
	trainerbattle_single TRAINER_GRUNT_MAGMA_HIDEOUT_10, MagmaHideout_3F_2R_Text_Grunt10Intro, MagmaHideout_3F_2R_Text_Grunt10Defeat
	msgbox MagmaHideout_3F_2R_Text_Grunt10PostBattle, MSGBOX_AUTOCLOSE
	end

MagmaHideout_3F_2R_Text_Grunt10Intro:
	.string "The sea's got animals in it.\pHas anyone told them about the drying?\pI wouldn't like to wake up flat.$"

MagmaHideout_3F_2R_Text_Grunt10Defeat:
	.string "I'm going to say something.$"

MagmaHideout_3F_2R_Text_Grunt10PostBattle:
	.string "I've written MAXIE a note.\pIt just says fish.\pHe'll know what I mean.$"

