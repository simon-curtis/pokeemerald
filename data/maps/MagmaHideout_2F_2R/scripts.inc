MagmaHideout_2F_2R_MapScripts::
	.byte 0

MagmaHideout_2F_2R_EventScript_Grunt15::
	trainerbattle_single TRAINER_GRUNT_MAGMA_HIDEOUT_15, MagmaHideout_2F_2R_Text_Grunt15Intro, MagmaHideout_2F_2R_Text_Grunt15Defeat
	msgbox MagmaHideout_2F_2R_Text_Grunt15PostBattle, MSGBOX_AUTOCLOSE
	end

MagmaHideout_2F_2R_EventScript_Grunt6::
	trainerbattle_single TRAINER_GRUNT_MAGMA_HIDEOUT_6, MagmaHideout_2F_2R_Text_Grunt6Intro, MagmaHideout_2F_2R_Text_Grunt6Defeat
	msgbox MagmaHideout_2F_2R_Text_Grunt6PostBattle, MSGBOX_AUTOCLOSE
	end

MagmaHideout_2F_2R_EventScript_Grunt7::
	trainerbattle_single TRAINER_GRUNT_MAGMA_HIDEOUT_7, MagmaHideout_2F_2R_Text_Grunt7Intro, MagmaHideout_2F_2R_Text_Grunt7Defeat
	msgbox MagmaHideout_2F_2R_Text_Grunt7PostBattle, MSGBOX_AUTOCLOSE
	end

MagmaHideout_2F_2R_EventScript_Grunt8::
	trainerbattle_single TRAINER_GRUNT_MAGMA_HIDEOUT_8, MagmaHideout_2F_2R_Text_Grunt8Intro, MagmaHideout_2F_2R_Text_Grunt8Defeat
	msgbox MagmaHideout_2F_2R_Text_Grunt8PostBattle, MSGBOX_AUTOCLOSE
	end

MagmaHideout_2F_2R_Text_Grunt15Intro:
	.string "MAXIE wants a dry sea by Friday.\pI haven't even started on the wet bit.$"

MagmaHideout_2F_2R_Text_Grunt15Defeat:
	.string "That's Friday gone.$"

MagmaHideout_2F_2R_Text_Grunt15PostBattle:
	.string "We've got GROUDON and the BLUE ORB.\pHe says that's all we need. I've kept\nthe receipt for the sacks.$"

MagmaHideout_2F_2R_Text_Grunt6Intro:
	.string "I'm sweating inside my eyelids.\pIs that one of the benefits?$"

MagmaHideout_2F_2R_Text_Grunt6Defeat:
	.string "I can hear myself evaporating.$"

MagmaHideout_2F_2R_Text_Grunt6PostBattle:
	.string "I applied to AQUA as well.\pThey said I was too damp. Apparently\nyou have to bring your own dry.$"

MagmaHideout_2F_2R_Text_Grunt7Intro:
	.string "Hear that rumbling?\pGROUDON's turned over.\pWe've lost the canteen.$"

MagmaHideout_2F_2R_Text_Grunt7Defeat:
	.string "There goes the other canteen.$"

MagmaHideout_2F_2R_Text_Grunt7PostBattle:
	.string "When it gets up, don't be underneath.\pThat's the whole briefing.$"

MagmaHideout_2F_2R_Text_Grunt8Intro:
	.string "That's our MAGMA EMBLEM.\pIt opens the entrance.\pWhy have we made the key into\nmerchandise?$"

MagmaHideout_2F_2R_Text_Grunt8Defeat:
	.string "We sell those.$"

MagmaHideout_2F_2R_Text_Grunt8PostBattle:
	.string "I've told MAXIE we need a lock.\pHe says the mountain's too old to learn\na new one.$"

