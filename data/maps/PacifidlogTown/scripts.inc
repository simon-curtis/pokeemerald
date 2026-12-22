PacifidlogTown_MapScripts::
	map_script MAP_SCRIPT_ON_TRANSITION, PacifidlogTown_OnTransition
	map_script MAP_SCRIPT_ON_RESUME, PacifidlogTown_OnResume
	.byte 0

PacifidlogTown_OnTransition:
	setflag FLAG_VISITED_PACIFIDLOG_TOWN
	end

PacifidlogTown_OnResume:
	setstepcallback STEP_CB_PACIFIDLOG_BRIDGE
	end

PacifidlogTown_EventScript_NinjaBoy::
	msgbox PacifidlogTown_Text_NeatHousesOnWater, MSGBOX_NPC
	end

PacifidlogTown_EventScript_Girl::
	msgbox PacifidlogTown_Text_FastRunningCurrent, MSGBOX_NPC
	end

PacifidlogTown_EventScript_Fisherman::
	msgbox PacifidlogTown_Text_SkyPillarTooScary, MSGBOX_NPC
	end

PacifidlogTown_EventScript_TownSign::
	msgbox PacifidlogTown_Text_TownSign, MSGBOX_SIGN
	end

PacifidlogTown_Text_FastRunningCurrent:
	.string "The currents west of PACIFIDLOG carry\nyou towards SLATEPORT.\pYou cannot swim back against them.\nDecide before the water decides.$"

PacifidlogTown_Text_NeatHousesOnWater:
	.string "Our houses float.\pThe estate agent said the garden was\nextensive.$"

PacifidlogTown_Text_SkyPillarTooScary:
	.string "SKY PILLAR is east of town, on the\nnorth side of ROUTE 131.\pI stay down here.\pUpstairs has too much underneath it.$"

PacifidlogTown_Text_TownSign:
	.string "PACIFIDLOG TOWN\pPlease do not untie the town.$"

