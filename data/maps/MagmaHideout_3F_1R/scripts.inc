MagmaHideout_3F_1R_MapScripts::
	.byte 0

MagmaHideout_3F_1R_EventScript_Grunt9::
	trainerbattle_single TRAINER_GRUNT_MAGMA_HIDEOUT_9, MagmaHideout_3F_1R_Text_Grunt9Intro, MagmaHideout_3F_1R_Text_Grunt9Defeat
	msgbox MagmaHideout_3F_1R_Text_Grunt9PostBattle, MSGBOX_AUTOCLOSE
	end

MagmaHideout_3F_1R_EventScript_Grunt16::
	trainerbattle_single TRAINER_GRUNT_MAGMA_HIDEOUT_16, MagmaHideout_3F_1R_Text_Grunt16Intro, MagmaHideout_3F_1R_Text_Grunt16Defeat
	msgbox MagmaHideout_3F_1R_Text_Grunt16PostBattle, MSGBOX_AUTOCLOSE
	end

MagmaHideout_3F_1R_Text_Grunt9Intro:
	.string "My left ear's cooked.\pI'm trying to turn slowly so they finish\ntogether.$"

MagmaHideout_3F_1R_Text_Grunt9Defeat:
	.string "That's the timer.$"

MagmaHideout_3F_1R_Text_Grunt9PostBattle:
	.string "The hood keeps the heat in.\pNobody will explain why that's good.$"

MagmaHideout_3F_1R_Text_Grunt16Intro:
	.string "Dry sea stacks better.\pYou can put a whole bay under a bed.\pDon't look at me like that. I've seen the\ndrawing.$"

MagmaHideout_3F_1R_Text_Grunt16Defeat:
	.string "It was a very clear drawing.$"

MagmaHideout_3F_1R_Text_Grunt16PostBattle:
	.string "AQUA want to move it wet.\pImagine carrying the Pacific up some\nstairs. Your sleeves would be ruined.$"

