@ Generated from content/opening/scripts.inc
LittlerootTown_MapScripts::
	map_script MAP_SCRIPT_ON_TRANSITION, Opening_OnTransition
	map_script MAP_SCRIPT_ON_FRAME_TABLE, Opening_OnFrame
	.byte 0

Opening_OnTransition:
	setflag FLAG_VISITED_LITTLEROOT_TOWN
	call Common_EventScript_SetupRivalGfxId
	call_if_eq VAR_OLDALE_RIVAL_STATE, 1, Opening_RivalReturned
	end

Opening_RivalReturned:
	setvar VAR_OLDALE_RIVAL_STATE, 2
	setflag FLAG_HIDE_OLDALE_TOWN_RIVAL
	return

Opening_OnFrame:
	map_script_2 VAR_LITTLEROOT_INTRO_STATE, 0, Opening_Introduction
	.2byte 0

Opening_Introduction:
	lockall
	setvar VAR_LITTLEROOT_INTRO_STATE, 7
	setvar VAR_LITTLEROOT_TOWN_STATE, 2
	setvar VAR_LITTLEROOT_RIVAL_STATE, 3
	setvar VAR_LITTLEROOT_HOUSES_STATE_BRENDAN, 2
	setvar VAR_LITTLEROOT_HOUSES_STATE_MAY, 2
	setflag FLAG_SYS_CLOCK_SET
	setflag FLAG_SYS_B_DASH
	setflag FLAG_VISITED_VOLCANO_HOUSE
	setflag FLAG_HIDE_LITTLEROOT_TOWN_MOM_OUTSIDE
	checkplayergender
	call_if_eq VAR_RESULT, MALE, Opening_MaleHousehold
	call_if_eq VAR_RESULT, FEMALE, Opening_FemaleHousehold
	msgbox Opening_Text_Arrival, MSGBOX_DEFAULT
	msgbox Opening_Text_North, MSGBOX_DEFAULT
	releaseall
	end

Opening_MaleHousehold:
	setrespawn HEAL_LOCATION_LITTLEROOT_TOWN_BRENDANS_HOUSE_2F
	setflag FLAG_HIDE_LITTLEROOT_TOWN_MAYS_HOUSE_MOM
	setflag FLAG_HIDE_LITTLEROOT_TOWN_BRENDANS_HOUSE_RIVAL_MOM
	setflag FLAG_HIDE_LITTLEROOT_TOWN_BRENDANS_HOUSE_RIVAL_SIBLING
	return
Opening_FemaleHousehold:
	setrespawn HEAL_LOCATION_LITTLEROOT_TOWN_MAYS_HOUSE_2F
	setflag FLAG_HIDE_LITTLEROOT_TOWN_BRENDANS_HOUSE_MOM
	setflag FLAG_HIDE_LITTLEROOT_TOWN_MAYS_HOUSE_RIVAL_MOM
	setflag FLAG_HIDE_LITTLEROOT_TOWN_MAYS_HOUSE_RIVAL_SIBLING
	return

Opening_EventScript_Clerk::
	msgbox Opening_Text_North, MSGBOX_NPC
	end
Opening_EventScript_Resident::
	msgbox Opening_Text_Resident, MSGBOX_NPC
	end
Opening_EventScript_Boy::
	msgbox Opening_Text_Boy, MSGBOX_NPC
	end
Opening_EventScript_Birch::
	msgbox Opening_Text_Birch, MSGBOX_NPC
	end

Opening_Text_Arrival:
	.string "You live here now.\pYour house is up there.\nYour mother is inside.$"
Opening_Text_North:
	.string "Professor BIRCH went north with\nan emergency bag.\pThe bag has returned without him.\pYou'd better go and see.$"
Opening_Text_Resident:
	.string "That's the sea.\pWe keep the rest underground.$"
Opening_Text_Boy:
	.string "The water gets smaller at night.\nSo the fish can reach the ceiling.$"
Opening_Text_Birch:
	.string "The professor is up north.\nI'm the one they leave here.$"

Opening_EventScript_QueueFront::
	msgbox Opening_Text_QueueFront, MSGBOX_NPC
	end
Opening_Text_QueueFront:
	.string "I'm waiting for it to open.$"

Opening_EventScript_QueueMiddle::
	msgbox Opening_Text_QueueMiddle, MSGBOX_NPC
	end
Opening_Text_QueueMiddle:
	.string "He was here when I got here.$"

Opening_EventScript_QueueBack::
	msgbox Opening_Text_QueueBack, MSGBOX_NPC
	end
Opening_Text_QueueBack:
	.string "I don't know.\nI saw a queue.$"

Opening_EventScript_TreeResident::
	msgbox Opening_Text_TreeResident, MSGBOX_NPC
	end
Opening_Text_TreeResident:
	.string "I used to live in that tree.\pThe stairs went.$"
