FallarborTown_MapScripts::
	map_script MAP_SCRIPT_ON_TRANSITION, FallarborTown_OnTransition
	.byte 0

FallarborTown_OnTransition:
	setflag FLAG_VISITED_FALLARBOR_TOWN
	setvar VAR_CONTEST_HALL_STATE, 0
	clearflag FLAG_CONTEST_SKETCH_CREATED
	end

FallarborTown_EventScript_ExpertM::
	lock
	faceplayer
	goto_if_set FLAG_DEFEATED_EVIL_TEAM_MT_CHIMNEY, FallarborTown_EventScript_ExpertMNormal
	msgbox FallarborTown_Text_ShadyCharactersCozmosHome, MSGBOX_DEFAULT
	release
	end

FallarborTown_EventScript_ExpertMNormal::
	msgbox FallarborTown_Text_RegionKnownForMeteors, MSGBOX_DEFAULT
	release
	end

FallarborTown_EventScript_Girl::
	msgbox FallarborTown_Text_MyPreciousAzurill, MSGBOX_NPC
	end

FallarborTown_EventScript_Gentleman::
	msgbox FallarborTown_Text_HaveYouChallengedFlannery, MSGBOX_NPC
	end

FallarborTown_EventScript_Azurill::
	lock
	faceplayer
	waitse
	playmoncry SPECIES_AZURILL, CRY_MODE_NORMAL
	msgbox FallarborTown_Text_Azurill, MSGBOX_DEFAULT
	waitmoncry
	release
	end

FallarborTown_EventScript_BattleTentSign::
	msgbox FallarborTown_Text_BattleTentSign, MSGBOX_SIGN
	end

FallarborTown_EventScript_TownSign::
	msgbox FallarborTown_Text_TownSign, MSGBOX_SIGN
	end

FallarborTown_EventScript_MoveTutorSign::
	msgbox FallarborTown_Text_MoveTutorSign, MSGBOX_SIGN
	end

FallarborTown_Text_ShadyCharactersCozmosHome:
	.string "MAGMA people have been visiting COZMO.\pOne asked whether a meteorite needs\ndescaling.\pI don't think they're here for science.$"

FallarborTown_Text_RegionKnownForMeteors:
	.string "A meteorite made METEOR FALLS long ago.\pIt came down very confidently for\nsomething that had never been here.$"

FallarborTown_Text_MyPreciousAzurill:
	.string "My AZURILL.\pSmooth on the outside. Full of private\nthoughts.$"

FallarborTown_Text_Azurill:
	.string "AZURILL: Rooreelooo.$"

FallarborTown_Text_HaveYouChallengedFlannery:
	.string "FLANNERY runs the GYM in LAVARIDGE.\nHer grandfather was in the ELITE FOUR.\pShe's finding her own way.\pMostly by increasing the temperature.$"

FallarborTown_Text_BattleTentSign:
	.string "FALLARBOR BATTLE TENT\pStrong teams welcome. Weak teams will\nbe noticed.$"

FallarborTown_Text_TownSign:
	.string "FALLARBOR TOWN\pThe gardens are small because the\nmountain keeps shedding.$"

FallarborTown_Text_MoveTutorSign:
	.string "MOVE TUTOR'S HOUSE\pYour POKéMON may have known this\nalready.$"

