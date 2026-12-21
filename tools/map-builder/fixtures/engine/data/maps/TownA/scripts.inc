TownA_MapScripts::
	.byte 0

TownA_EventScript_Guide::
	msgbox TownA_Text_Guide, MSGBOX_NPC
	call Common_EventScript_Shared
	end

TownA_EventScript_EngineHook::
	setflag FLAG_STORY_ONLY
	end

TownA_EventScript_Sign::
	msgbox TownA_Text_Sign, MSGBOX_SIGN
	end

TownA_EventScript_GiveStarter::
	showmonpic SPECIES_TREECKO, 10, 3
	givemon SPECIES_TREECKO, 5
	goto_if_eq VAR_RESULT, MON_GIVEN_TO_PARTY, TownA_EventScript_StarterToParty
	goto_if_eq VAR_RESULT, MON_GIVEN_TO_PC, TownA_EventScript_StarterToPC
	hidemonpic
	goto Common_EventScript_NoRoom
	end

TownA_EventScript_StarterToParty::
	msgbox TownA_Text_Received, MSGBOX_DEFAULT
	hidemonpic
	end

TownA_EventScript_StarterToPC::
	call Common_EventScript_Shared
	hidemonpic
	end

TownA_Text_Guide:
	.string "Welcome to TOWN A.$"

TownA_Text_Sign:
	.string "TOWN A
"
	.string "A fixture of a town.$"

TownA_Text_Received:
	.string "Received TREECKO!$"

TownA_Movement_Walk:
	walk_down
	step_end
