Route109_SeashoreHouse_MapScripts::
	map_script MAP_SCRIPT_ON_TRANSITION, Route109_SeashoreHouse_OnTransition
	.byte 0

Route109_SeashoreHouse_OnTransition:
	setflag FLAG_LANDMARK_SEASHORE_HOUSE
	end

Route109_SeashoreHouse_EventScript_Owner::
	lock
	faceplayer
	goto_if_set FLAG_RECEIVED_6_SODA_POP, Route109_SeashoreHouse_EventScript_AlreadyReceivedSodaPop
	goto_if_set FLAG_DEFEATED_SEASHORE_HOUSE, Route109_SeashoreHouse_EventScript_DefeatedTrainers
	goto_if_set FLAG_TEMP_2, Route109_SeashoreHouse_EventScript_AlreadyGaveIntroduction
	msgbox Route109_SeashoreHouse_Text_SeashoreHouseIntro, MSGBOX_DEFAULT
	setflag FLAG_TEMP_2
	release
	end

Route109_SeashoreHouse_EventScript_AlreadyGaveIntroduction::
	msgbox Route109_SeashoreHouse_Text_ShowMeSomeHotMatches, MSGBOX_DEFAULT
	release
	end

Route109_SeashoreHouse_EventScript_DefeatedTrainers::
	msgbox Route109_SeashoreHouse_Text_TakeTheseSodaPopBottles, MSGBOX_DEFAULT
	giveitem ITEM_SODA_POP, 6
	goto_if_eq VAR_RESULT, FALSE, Route109_SeashoreHouse_EventScript_BagFull
	setflag FLAG_RECEIVED_6_SODA_POP
	release
	end

Route109_SeashoreHouse_EventScript_BagFull::
	msgbox Route109_SeashoreHouse_Text_BagFull, MSGBOX_DEFAULT
	release
	end

Route109_SeashoreHouse_EventScript_AlreadyReceivedSodaPop::
	showmoneybox 0, 0
	msgbox Route109_SeashoreHouse_Text_WantToBuySodaPop, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, YES, Route109_SeashoreHouse_EventScript_BuySodaPop
	msgbox Route109_SeashoreHouse_Text_ThatsTooBad, MSGBOX_DEFAULT
	hidemoneybox
	release
	end

Route109_SeashoreHouse_EventScript_BuySodaPop::
	checkmoney 300
	goto_if_eq VAR_RESULT, FALSE, Route109_SeashoreHouse_EventScript_NotEnoughMoney
	checkitemspace ITEM_SODA_POP
	goto_if_eq VAR_RESULT, FALSE, Route109_SeashoreHouse_EventScript_NotEnoughSpace
	msgbox Route109_SeashoreHouse_Text_HereYouGo, MSGBOX_DEFAULT
	removemoney 300
	updatemoneybox
	giveitem ITEM_SODA_POP
	hidemoneybox
	release
	end

Route109_SeashoreHouse_EventScript_NotEnoughMoney::
	msgbox Route109_SeashoreHouse_Text_NotEnoughMoney, MSGBOX_DEFAULT
	hidemoneybox
	release
	end

Route109_SeashoreHouse_EventScript_NotEnoughSpace::
	msgbox gText_TooBadBagIsFull, MSGBOX_DEFAULT
	hidemoneybox
	release
	end

Route109_SeashoreHouse_EventScript_Dwayne::
	trainerbattle_single TRAINER_DWAYNE, Route109_SeashoreHouse_Text_DwayneIntro, Route109_SeashoreHouse_Text_DwayneDefeated, Route109_SeashoreHouse_EventScript_CheckTrainersCompletion
	msgbox Route109_SeashoreHouse_Text_DwaynePostBattle, MSGBOX_AUTOCLOSE
	end

Route109_SeashoreHouse_EventScript_Johanna::
	trainerbattle_single TRAINER_JOHANNA, Route109_SeashoreHouse_Text_JohannaIntro, Route109_SeashoreHouse_Text_JohannaDefeated, Route109_SeashoreHouse_EventScript_CheckTrainersCompletion
	msgbox Route109_SeashoreHouse_Text_JohannaPostBattle, MSGBOX_AUTOCLOSE
	end

Route109_SeashoreHouse_EventScript_Simon::
	trainerbattle_single TRAINER_SIMON, Route109_SeashoreHouse_Text_SimonIntro, Route109_SeashoreHouse_Text_SimonDefeated, Route109_SeashoreHouse_EventScript_CheckTrainersCompletion
	msgbox Route109_SeashoreHouse_Text_SimonPostBattle, MSGBOX_AUTOCLOSE
	end

Route109_SeashoreHouse_EventScript_CheckTrainersCompletion::
	goto_if_not_defeated TRAINER_DWAYNE, Route109_SeashoreHouse_EventScript_TrainersNotCompleted
	goto_if_not_defeated TRAINER_JOHANNA, Route109_SeashoreHouse_EventScript_TrainersNotCompleted
	goto_if_not_defeated TRAINER_SIMON, Route109_SeashoreHouse_EventScript_TrainersNotCompleted
	setflag FLAG_DEFEATED_SEASHORE_HOUSE
	release
	end

Route109_SeashoreHouse_EventScript_TrainersNotCompleted::
	release
	end

Route109_SeashoreHouse_Text_SeashoreHouseIntro:
	.string "I'm MR. SEA. I own this house.\pNo relation to the water outside.\pBeat all the TRAINERS here and I'll give\nyou a reward.$"

Route109_SeashoreHouse_Text_ShowMeSomeHotMatches:
	.string "Beat every TRAINER in the house.\pI like to see people settle things near\nmy furniture.$"

Route109_SeashoreHouse_Text_TakeTheseSodaPopBottles:
	.string "You've beaten everyone.\pSix bottles of SODA POP for you.\pThe bubbles are still arguing. Leave\nthem to it.$"

Route109_SeashoreHouse_Text_BagFull:
	.string "Your BAG's full. Make room and come back\nfor the bottles.\pI'll stop them getting ideas.$"

Route109_SeashoreHouse_Text_WantToBuySodaPop:
	.string "SODA POP. ¥300 a bottle. POKéMON like it\ntoo.\pWant one?$"

Route109_SeashoreHouse_Text_HereYouGo:
	.string "There you go.\pOpen the top. We've had incidents.$"

Route109_SeashoreHouse_Text_NotEnoughMoney:
	.string "Not enough money.\pI can't sell you just the wet.$"

Route109_SeashoreHouse_Text_ThatsTooBad:
	.string "All right.\pI'll put it back with its friends.$"

Route109_SeashoreHouse_Text_DwayneIntro:
	.string "I battle here every time I dock.\pThe floor's learnt to brace itself.$"

Route109_SeashoreHouse_Text_DwayneDefeated:
	.string "Good floor. Stayed put.$"

Route109_SeashoreHouse_Text_DwaynePostBattle:
	.string "Battle, cold SODA POP, back to the ship.\pIf I change the order, the day gets\nconfused.$"

Route109_SeashoreHouse_Text_JohannaIntro:
	.string "I came in for a drink.\pApparently there's a whole POKéMON\nsituation first.$"

Route109_SeashoreHouse_Text_JohannaDefeated:
	.string "Can I have it now?$"

Route109_SeashoreHouse_Text_JohannaPostBattle:
	.string "I'll have a SODA POP.\pWithout a rematch in it.$"

Route109_SeashoreHouse_Text_SimonIntro:
	.string "My POKéMON are great.\pI've told everyone in the building.\nPlease don't make this awkward.$"

Route109_SeashoreHouse_Text_SimonDefeated:
	.string "Everyone's heard that, then.$"

Route109_SeashoreHouse_Text_SimonPostBattle:
	.string "A POKéMON with SURF could carry me\nacross water.\pUntil then, this inner tube is the only\none taking my weight seriously.$"

