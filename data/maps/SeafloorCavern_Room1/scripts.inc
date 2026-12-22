SeafloorCavern_Room1_MapScripts::
	.byte 0

SeafloorCavern_Room1_EventScript_Grunt1::
	trainerbattle_single TRAINER_GRUNT_SEAFLOOR_CAVERN_1, SeafloorCavern_Room1_Text_Grunt1Intro, SeafloorCavern_Room1_Text_Grunt1Defeat
	msgbox SeafloorCavern_Room1_Text_Grunt1PostBattle, MSGBOX_AUTOCLOSE
	end

SeafloorCavern_Room1_EventScript_Grunt2::
	trainerbattle_single TRAINER_GRUNT_SEAFLOOR_CAVERN_2, SeafloorCavern_Room1_Text_Grunt2Intro, SeafloorCavern_Room1_Text_Grunt2Defeat
	msgbox SeafloorCavern_Room1_Text_Grunt2PostBattle, MSGBOX_AUTOCLOSE
	end

SeafloorCavern_Room1_Text_Grunt1Intro:
	.string "Go home.\pWe are bringing the sea round later. You\ncan meet us there.$"

SeafloorCavern_Room1_Text_Grunt1Defeat:
	.string "Could you take me home with you?$"

SeafloorCavern_Room1_Text_Grunt1PostBattle:
	.string "If I get promoted, I get to stand\nsomewhere dry.\pThat is the entire benefits package.$"

SeafloorCavern_Room1_Text_Grunt2Intro:
	.string "I spent the whole submarine ride inside\na rolled carpet.\pBattle me before I curl back up.$"

SeafloorCavern_Room1_Text_Grunt2Defeat:
	.string "Too late. My knees are remembering.$"

SeafloorCavern_Room1_Text_Grunt2PostBattle:
	.string "ARCHIE would not leave the carpet\nbehind.\pHe said KYOGRE would want to see a\nsample.$"

