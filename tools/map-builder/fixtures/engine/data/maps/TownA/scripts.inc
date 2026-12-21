TownA_MapScripts::
	.byte 0

TownA_EventScript_Guide::
	msgbox TownA_Text_Guide, MSGBOX_NPC
	call Common_EventScript_Shared
	end

TownA_EventScript_EngineHook::
	setflag FLAG_STORY_ONLY
	end

TownA_Text_Guide:
	.string "Welcome to TOWN A.$"

TownA_Movement_Walk:
	walk_down
	step_end
