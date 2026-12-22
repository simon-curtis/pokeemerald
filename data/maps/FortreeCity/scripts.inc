FortreeCity_MapScripts::
	map_script MAP_SCRIPT_ON_TRANSITION, FortreeCity_OnTransition
	map_script MAP_SCRIPT_ON_RESUME, FortreeCity_OnResume
	.byte 0

FortreeCity_OnTransition:
	setflag FLAG_VISITED_FORTREE_CITY
	end

FortreeCity_OnResume:
	setstepcallback STEP_CB_FORTREE_BRIDGE
	end

FortreeCity_EventScript_Man::
	msgbox FortreeCity_Text_SawGiganticPokemonInSky, MSGBOX_NPC
	end

FortreeCity_EventScript_Woman::
	lock
	faceplayer
	goto_if_set FLAG_KECLEON_FLED_FORTREE, FortreeCity_EventScript_WomanGymAccessible
	msgbox FortreeCity_Text_SomethingBlockingGym, MSGBOX_DEFAULT
	release
	end

FortreeCity_EventScript_WomanGymAccessible::
	msgbox FortreeCity_Text_ThisTimeIllBeatWinona, MSGBOX_DEFAULT
	release
	end

FortreeCity_EventScript_Girl::
	msgbox FortreeCity_Text_TreesGrowByDrinkingRainwater, MSGBOX_NPC
	end

FortreeCity_EventScript_OldMan::
	msgbox FortreeCity_Text_EveryoneHealthyAndLively, MSGBOX_NPC
	end

FortreeCity_EventScript_Boy::
	msgbox FortreeCity_Text_BugPokemonComeThroughWindow, MSGBOX_NPC
	end

FortreeCity_EventScript_GameboyKid::
	msgbox FortreeCity_Text_PokemonThatEvolveWhenTraded, MSGBOX_NPC
	end

FortreeCity_EventScript_CitySign::
	msgbox FortreeCity_Text_CitySign, MSGBOX_SIGN
	end

FortreeCity_EventScript_GymSign::
	msgbox FortreeCity_Text_GymSign, MSGBOX_SIGN
	end

FortreeCity_EventScript_Kecleon::
	lock
	faceplayer
	checkitem ITEM_DEVON_SCOPE
	goto_if_eq VAR_RESULT, TRUE, FortreeCity_EventScript_AskUseDevonScope
	msgbox FortreeCity_Text_SomethingUnseeable, MSGBOX_DEFAULT
	release
	end

FortreeCity_EventScript_AskUseDevonScope::
	msgbox FortreeCity_Text_UnseeableUseDevonScope, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, YES, FortreeCity_EventScript_UseDevonScope
	release
	end

FortreeCity_EventScript_UseDevonScope::
	msgbox FortreeCity_Text_UsedDevonScopePokemonFled, MSGBOX_DEFAULT
	closemessage
	applywaitmovement VAR_LAST_TALKED, Movement_KecleonAppears
	waitse
	playmoncry SPECIES_KECLEON, CRY_MODE_ENCOUNTER
	delay 40
	waitmoncry
	applywaitmovement VAR_LAST_TALKED, FortreeCity_Movement_KecleonFlee
	removeobject VAR_LAST_TALKED
	setflag FLAG_KECLEON_FLED_FORTREE
	release
	end

FortreeCity_Movement_KecleonFlee:
	walk_right
	step_end

FortreeCity_Text_SawGiganticPokemonInSky:
	.string "A huge green POKéMON flew towards\nROUTE 131.\pLooked like it was going home to get\nsomething.\pYou smell of volcano. Did it follow you?$"

FortreeCity_Text_SomethingBlockingGym:
	.string "Something invisible is blocking the GYM.\pSTEVEN's out on ROUTE 120. He knows\nabout this sort of thing.\pI only know about things I can see.$"

FortreeCity_Text_ThisTimeIllBeatWinona:
	.string "The way to WINONA's open.\pI've prepared for flying POKéMON by\nlooking up all morning.$"

FortreeCity_Text_TreesGrowByDrinkingRainwater:
	.string "Trees drink through their feet.\pThat's why they never get invited\nanywhere with a carpet.$"

FortreeCity_Text_EveryoneHealthyAndLively:
	.string "Living in a tree keeps you young.\pMy grandfather's down to forty.\pWe'll have to stop him before he gets\nsmall enough to fall through the\pboards.$"

FortreeCity_Text_BugPokemonComeThroughWindow:
	.string "A BUG POKéMON came in through my window\nand laid eggs in the clock.\pIt goes off at six legs now.$"

FortreeCity_Text_PokemonThatEvolveWhenTraded:
	.string "Some POKéMON evolve when traded.\pI change my voice when I answer\nsomeone else's phone. Same thing.$"

FortreeCity_Text_SomethingUnseeable:
	.string "Something invisible is blocking the\npath.\pIt feels occupied.$"

FortreeCity_Text_UnseeableUseDevonScope:
	.string "Something invisible is blocking the\npath.\pUse the DEVON SCOPE?$"

FortreeCity_Text_UsedDevonScopePokemonFled:
	.string "{PLAYER} used the DEVON SCOPE.\pThe invisible POKéMON became visible\nand fled.\pThe path is clear.$"

FortreeCity_Text_CitySign:
	.string "FORTREE CITY\pPlease do not water the houses after\ndark. People are sleeping.$"

FortreeCity_Text_GymSign:
	.string "FORTREE POKéMON GYM\nLEADER: WINONA\pAnything above head height belongs to\nthe birds.$"

