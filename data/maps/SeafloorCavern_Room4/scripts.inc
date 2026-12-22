SeafloorCavern_Room4_MapScripts::
	.byte 0

SeafloorCavern_Room4_EventScript_Grunt3::
	trainerbattle_single TRAINER_GRUNT_SEAFLOOR_CAVERN_3, SeafloorCavern_Room4_Text_Grunt3Intro, SeafloorCavern_Room4_Text_Grunt3Defeat
	msgbox SeafloorCavern_Room4_Text_Grunt3PostBattle, MSGBOX_AUTOCLOSE
	end

SeafloorCavern_Room4_EventScript_Grunt4::
	trainerbattle_single TRAINER_GRUNT_SEAFLOOR_CAVERN_4, SeafloorCavern_Room4_Text_Grunt4Intro, SeafloorCavern_Room4_Text_Grunt4Defeat
	msgbox SeafloorCavern_Room4_Text_Grunt4PostBattle, MSGBOX_AUTOCLOSE
	end

SeafloorCavern_Room4_Text_Grunt3Intro:
	.string "Which way did you come in?\pTell me after the battle. I have to do\nthis bit first.$"

SeafloorCavern_Room4_Text_Grunt3Defeat:
	.string "Right. Directions, please.$"

SeafloorCavern_Room4_Text_Grunt3PostBattle:
	.string "I cannot find the exit.\pEvery rock looks like the one I was told\nto turn left at.$"

SeafloorCavern_Room4_Text_Grunt4Intro:
	.string "Stop.\pMy partner is trying to remember the\nmap. You are standing in the north.$"

SeafloorCavern_Room4_Text_Grunt4Defeat:
	.string "North has beaten me.$"

SeafloorCavern_Room4_Text_Grunt4PostBattle:
	.string "The map is still in the submarine.\pWe brought all eight hundred miles of\ncarpet, though.$"

