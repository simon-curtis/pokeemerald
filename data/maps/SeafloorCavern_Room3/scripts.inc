SeafloorCavern_Room3_MapScripts::
	.byte 0

SeafloorCavern_Room3_EventScript_Shelly::
	trainerbattle_single TRAINER_SHELLY_SEAFLOOR_CAVERN, SeafloorCavern_Room3_Text_ShellyIntro, SeafloorCavern_Room3_Text_ShellyDefeat
	msgbox SeafloorCavern_Room3_Text_ShellyPostBattle, MSGBOX_AUTOCLOSE
	end

SeafloorCavern_Room3_EventScript_Grunt5::
	trainerbattle_single TRAINER_GRUNT_SEAFLOOR_CAVERN_5, SeafloorCavern_Room3_Text_Grunt5Intro, SeafloorCavern_Room3_Text_Grunt5Defeat
	msgbox SeafloorCavern_Room3_Text_Grunt5PostBattle, MSGBOX_AUTOCLOSE
	end

SeafloorCavern_Room3_Text_ShellyIntro:
	.string "SHELLY: You got here without a\nsubmarine?\pWe stole one. We modified it. We spent an\nhour reversing out of a fish.\pYou just came down?\pI need to battle something.$"

SeafloorCavern_Room3_Text_ShellyDefeat:
	.string "That did not improve matters.$"

SeafloorCavern_Room3_Text_ShellyPostBattle:
	.string "SHELLY: ARCHIE is further in.\pHe says the sea can go in every house\nat once.\pI keep asking what happens to the\npeople already in the houses.$"

SeafloorCavern_Room3_Text_Grunt5Intro:
	.string "We need KYOGRE to move the sea.\pThe bucket trial was taking too long.$"

SeafloorCavern_Room3_Text_Grunt5Defeat:
	.string "I would like my bucket back.$"

SeafloorCavern_Room3_Text_Grunt5PostBattle:
	.string "You ask a lot of questions.\pWe used to have someone who did that.\nHe works in buckets now.$"

