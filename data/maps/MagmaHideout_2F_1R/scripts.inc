MagmaHideout_2F_1R_MapScripts::
	.byte 0

MagmaHideout_2F_1R_EventScript_Grunt14::
	trainerbattle_single TRAINER_GRUNT_MAGMA_HIDEOUT_14, MagmaHideout_2F_1R_Text_Grunt14Intro, MagmaHideout_2F_1R_Text_Grunt14Defeat
	msgbox MagmaHideout_2F_1R_Text_Grunt14PostBattle, MSGBOX_AUTOCLOSE
	end

MagmaHideout_2F_1R_EventScript_Grunt3::
	trainerbattle_single TRAINER_GRUNT_MAGMA_HIDEOUT_3, MagmaHideout_2F_1R_Text_Grunt3Intro, MagmaHideout_2F_1R_Text_Grunt3Defeat
	msgbox MagmaHideout_2F_1R_Text_Grunt3PostBattle, MSGBOX_AUTOCLOSE
	end

MagmaHideout_2F_1R_EventScript_Grunt4::
	trainerbattle_single TRAINER_GRUNT_MAGMA_HIDEOUT_4, MagmaHideout_2F_1R_Text_Grunt4Intro, MagmaHideout_2F_1R_Text_Grunt4Defeat
	msgbox MagmaHideout_2F_1R_Text_Grunt4PostBattle, MSGBOX_AUTOCLOSE
	end

MagmaHideout_2F_1R_EventScript_Grunt5::
	trainerbattle_single TRAINER_GRUNT_MAGMA_HIDEOUT_5, MagmaHideout_2F_1R_Text_Grunt5Intro, MagmaHideout_2F_1R_Text_Grunt5Defeat
	msgbox MagmaHideout_2F_1R_Text_Grunt5PostBattle, MSGBOX_AUTOCLOSE
	end

MagmaHideout_2F_1R_Text_Grunt14Intro:
	.string "Where's your hood?\pThe volcano can see your whole head.$"

MagmaHideout_2F_1R_Text_Grunt14Defeat:
	.string "It knows what you look like now.$"

MagmaHideout_2F_1R_Text_Grunt14PostBattle:
	.string "Volcanoes remember faces.\pThat's why mountains don't have\nwindows.$"

MagmaHideout_2F_1R_Text_Grunt3Intro:
	.string "Stop.\pI've got to ask everyone how dry they\nwant the sea.$"

MagmaHideout_2F_1R_Text_Grunt3Defeat:
	.string "I'll put you down as very.$"

MagmaHideout_2F_1R_Text_Grunt3PostBattle:
	.string "Someone said medium rare.\pI haven't passed that on.$"

MagmaHideout_2F_1R_Text_Grunt4Intro:
	.string "Don't interrupt. I'm stirring the air.$"

MagmaHideout_2F_1R_Text_Grunt4Defeat:
	.string "You've let it settle.$"

MagmaHideout_2F_1R_Text_Grunt4PostBattle:
	.string "Hot air gets a skin on it if you leave it.\pMAXIE likes the skin. Saves it in a jar.$"

MagmaHideout_2F_1R_Text_Grunt5Intro:
	.string "Have you seen a red man?\pNo, a different one.$"

MagmaHideout_2F_1R_Text_Grunt5Defeat:
	.string "I'll ask someone else.$"

MagmaHideout_2F_1R_Text_Grunt5PostBattle:
	.string "I used to know everyone's names.\pThen we got the hoods and I\naccidentally married TABITHA.$"

