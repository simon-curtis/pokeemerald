OldaleTown_PokemonCenter_1F_MapScripts::
	map_script MAP_SCRIPT_ON_TRANSITION, OldaleTown_PokemonCenter_1F_OnTransition
	map_script MAP_SCRIPT_ON_RESUME, CableClub_OnResume
	map_script MAP_SCRIPT_ON_FRAME_TABLE, OldaleTown_PokemonCenter_1F_OnFrame
	.byte 0

OldaleTown_PokemonCenter_1F_OnTransition:
	setrespawn HEAL_LOCATION_OLDALE_TOWN
	call Common_EventScript_UpdateBrineyLocation
	setvar VAR_TEMP_1, 0
	call_if_unset FLAG_BOUGHT_HEALTH_INSURANCE, OldaleTown_PokemonCenter_1F_ArmInsurance
	end

OldaleTown_PokemonCenter_1F_EventScript_Nurse::
	setvar VAR_0x800B, LOCALID_OLDALE_NURSE
	call Common_EventScript_PkmnCenterNurse
	waitmessage
	waitbuttonpress
	release
	end

OldaleTown_PokemonCenter_1F_EventScript_Gentleman::
	msgbox OldaleTown_PokemonCenter_1F_Text_TrainersCanUsePC, MSGBOX_NPC
	end

OldaleTown_PokemonCenter_1F_EventScript_Boy::
	msgbox OldaleTown_PokemonCenter_1F_Text_PokemonCentersAreGreat, MSGBOX_NPC
	end

OldaleTown_PokemonCenter_1F_EventScript_Girl::
	lock
	faceplayer
	goto_if_set FLAG_SYS_POKEDEX_GET, OldaleTown_PokemonCenter_1F_EventScript_WirelessClubAvailable
	msgbox OldaleTown_PokemonCenter_1F_Text_WirelessClubNotAvailable, MSGBOX_DEFAULT
	release
	end

OldaleTown_PokemonCenter_1F_EventScript_WirelessClubAvailable::
	msgbox OldaleTown_PokemonCenter_1F_Text_TradedInWirelessClub, MSGBOX_DEFAULT
	release
	end

OldaleTown_PokemonCenter_1F_Text_TrainersCanUsePC:
	.string "You can put dead POKéMON in the PC.\pBox 3 is mostly my fault.$"

OldaleTown_PokemonCenter_1F_Text_PokemonCentersAreGreat:
	.string "I came in with a broken leg and left with\na mortgage.\pThey let me keep the leg.$"

OldaleTown_PokemonCenter_1F_Text_WirelessClubNotAvailable:
	.string "Upstairs isn't ready yet.\pThey've put the wireless in but it keeps\ncrawling down the stairs.$"

OldaleTown_PokemonCenter_1F_Text_TradedInWirelessClub:
	.string "You can trade POKéMON upstairs now.\pI sent mine across without its\ntrousers.\pIt won't speak to me.$"


OldaleTown_PokemonCenter_1F_Text_ExtraBones:
	.string "NURSE: Please count your POKéMON's\nbones before we begin.\pThe machine's been putting in extras.$"

OldaleTown_PokemonCenter_1F_ArmInsurance::
	setvar VAR_TEMP_1, 1
	return

OldaleTown_PokemonCenter_1F_OnFrame:
	map_script_2 VAR_TEMP_1, 1, OldaleTown_PokemonCenter_1F_Insurance
	.2byte 0

OldaleTown_PokemonCenter_1F_Insurance::
	lockall
	setvar VAR_TEMP_1, 0
	applywaitmovement LOCALID_OLDALE_INSURANCE_AIDE, OldaleTown_PokemonCenter_1F_AideApproach
	applywaitmovement LOCALID_PLAYER, Common_Movement_FaceRight
	message OldaleTown_PokemonCenter_1F_Text_InsuranceOffer
	waitmessage
	multichoice 0, 0, MULTI_INSURANCE_YES_YES, TRUE
	msgbox OldaleTown_PokemonCenter_1F_Text_InsurancePrice, MSGBOX_DEFAULT
	closemessage
	special ShowInsuranceTerms
	waitstate
	removemoney 4000
	setflag FLAG_BOUGHT_HEALTH_INSURANCE
	msgbox OldaleTown_PokemonCenter_1F_Text_InsurancePaid, MSGBOX_DEFAULT
	closemessage
	applywaitmovement LOCALID_OLDALE_INSURANCE_AIDE, OldaleTown_PokemonCenter_1F_AideLeave
	removeobject LOCALID_OLDALE_INSURANCE_AIDE
	releaseall
	end

OldaleTown_PokemonCenter_1F_AideApproach:
	walk_fast_left
	walk_fast_left
	step_end

OldaleTown_PokemonCenter_1F_AideLeave:
	walk_fast_right
	walk_fast_right
	step_end

OldaleTown_PokemonCenter_1F_Text_InsuranceOffer:
	.string "AIDE: I'm the professor's aide.\pWould you like health insurance?$"

OldaleTown_PokemonCenter_1F_Text_InsurancePrice:
	.string "It will cost ¥4000. Please read the\nterms and conditions carefully.$"

OldaleTown_PokemonCenter_1F_Text_InsurancePaid:
	.string "{PLAYER} spent ¥4000 on insurance.$"
