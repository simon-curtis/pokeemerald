MtChimney_MapScripts::
	map_script MAP_SCRIPT_ON_RESUME, MtChimney_OnResume
	map_script MAP_SCRIPT_ON_TRANSITION, MtChimney_OnTransition
	.byte 0

MtChimney_OnTransition:
	setvar VAR_JAGGED_PASS_ASH_WEATHER, 1
	end

MtChimney_OnResume:
	setstepcallback STEP_CB_ASH
	end

MtChimney_EventScript_Archie::
	lock
	faceplayer
	call_if_unset FLAG_EVIL_LEADER_PLEASE_STOP, MtChimney_EventScript_ArchieGoStopTeamMagma
	call_if_set FLAG_EVIL_LEADER_PLEASE_STOP, MtChimney_EventScript_ArchieBusyFighting
	closemessage
	applywaitmovement LOCALID_MT_CHIMNEY_ARCHIE, Common_Movement_FaceOriginalDirection
	setflag FLAG_EVIL_LEADER_PLEASE_STOP
	release
	end

MtChimney_EventScript_ArchieGoStopTeamMagma::
	msgbox MtChimney_Text_ArchieGoStopTeamMagma, MSGBOX_DEFAULT
	return

MtChimney_EventScript_ArchieBusyFighting::
	msgbox MtChimney_Text_ArchieIHaveMyHandsFull, MSGBOX_DEFAULT
	return

MtChimney_EventScript_Maxie::
	lockall
	playbgm MUS_ENCOUNTER_MAGMA, FALSE
	msgbox MtChimney_Text_MeteoriteWillActivateVolcano, MSGBOX_DEFAULT
	applywaitmovement LOCALID_MT_CHIMNEY_MAXIE, Common_Movement_FacePlayer
	playse SE_PIN
	applywaitmovement LOCALID_MT_CHIMNEY_MAXIE, Common_Movement_ExclamationMark
	applywaitmovement LOCALID_MT_CHIMNEY_MAXIE, Common_Movement_Delay48
	msgbox MtChimney_Text_MaxieIntro, MSGBOX_DEFAULT
	trainerbattle_no_intro TRAINER_MAXIE_MT_CHIMNEY, MtChimney_Text_MaxieDefeat
	msgbox MtChimney_Text_MaxieYouHaventSeenLastOfMagma, MSGBOX_DEFAULT
	closemessage
	delay 30
	fadescreen FADE_TO_BLACK
	removeobject LOCALID_MT_CHIMNEY_MAXIE
	removeobject LOCALID_MT_CHIMNEY_MAGMA_GRUNT_1
	removeobject LOCALID_MT_CHIMNEY_TABITHA
	removeobject LOCALID_MT_CHIMNEY_MAGMA_GRUNT_2
	setflag FLAG_HIDE_MT_CHIMNEY_TEAM_MAGMA
	fadescreen FADE_FROM_BLACK
	setobjectxyperm LOCALID_MT_CHIMNEY_ARCHIE, 10, 12
	addobject LOCALID_MT_CHIMNEY_ARCHIE
	call_if_eq VAR_FACING, DIR_EAST, MtChimney_EventScript_ArchieApproachPlayerEast
	call_if_eq VAR_FACING, DIR_NORTH, MtChimney_EventScript_ArchieApproachPlayerNorth
	applywaitmovement LOCALID_PLAYER, Common_Movement_WalkInPlaceFasterLeft
	msgbox MtChimney_Text_ArchieThankYou, MSGBOX_DEFAULT
	closemessage
	call_if_eq VAR_FACING, DIR_EAST, MtChimney_EventScript_ArchieExitEast
	call_if_eq VAR_FACING, DIR_NORTH, MtChimney_EventScript_ArchieExitNorth
	removeobject LOCALID_MT_CHIMNEY_ARCHIE
	setflag FLAG_HIDE_MT_CHIMNEY_TEAM_AQUA
	setflag FLAG_DEFEATED_EVIL_TEAM_MT_CHIMNEY
	clearflag FLAG_HIDE_FALLARBOR_HOUSE_PROF_COZMO
	setflag FLAG_HIDE_METEOR_FALLS_1F_1R_COZMO
	clearflag FLAG_HIDE_MT_CHIMNEY_LAVA_COOKIE_LADY
	releaseall
	end

MtChimney_EventScript_ArchieApproachPlayerEast::
	applywaitmovement LOCALID_MT_CHIMNEY_ARCHIE, MtChimney_Movement_ArchieApproachPlayerEast
	return

MtChimney_EventScript_ArchieApproachPlayerNorth::
	applywaitmovement LOCALID_MT_CHIMNEY_ARCHIE, MtChimney_Movement_ArchieApproachPlayerNorth
	return

MtChimney_EventScript_ArchieExitEast::
	applywaitmovement LOCALID_MT_CHIMNEY_ARCHIE, MtChimney_Movement_ArchieExitEast
	return

MtChimney_EventScript_ArchieExitNorth::
	applywaitmovement LOCALID_MT_CHIMNEY_ARCHIE, MtChimney_Movement_ArchieExitNorth
	return

MtChimney_EventScript_LavaCookieLady::
	lock
	faceplayer
	showmoneybox 0, 0
	msgbox MtChimney_Text_LavaCookiesJust200, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, NO, MtChimney_EventScript_DeclineLavaCookie
	checkmoney 200
	goto_if_eq VAR_RESULT, FALSE, MtChimney_EventScript_NotEnoughMoney
	msgbox MtChimney_Text_ThankYouDear, MSGBOX_DEFAULT
	checkitemspace ITEM_LAVA_COOKIE
	call_if_eq VAR_RESULT, TRUE, MtChimney_EventScript_RemoveMoney
	giveitem ITEM_LAVA_COOKIE
	goto_if_eq VAR_RESULT, FALSE, MtChimney_EventScript_BagIsFull
	hidemoneybox
	release
	end

MtChimney_EventScript_BagIsFull::
	msgbox gText_TooBadBagIsFull, MSGBOX_DEFAULT
	hidemoneybox
	release
	end

MtChimney_EventScript_RemoveMoney::
	removemoney 200
	updatemoneybox
	return

MtChimney_EventScript_DeclineLavaCookie::
	msgbox MtChimney_Text_OhFineThen, MSGBOX_DEFAULT
	hidemoneybox
	release
	end

MtChimney_EventScript_NotEnoughMoney::
	msgbox MtChimney_Text_YouveNotGotTheMoney, MSGBOX_DEFAULT
	hidemoneybox
	release
	end

MtChimney_Movement_ArchieApproachPlayerEast:
	walk_up
	walk_up
	walk_up
	walk_up
	walk_up
	walk_up
	walk_right
	step_end

MtChimney_Movement_ArchieExitEast:
	walk_left
	walk_down
	walk_down
	walk_down
	walk_down
	walk_down
	walk_down
	walk_down
	step_end

MtChimney_Movement_ArchieApproachPlayerNorth:
	walk_up
	walk_up
	walk_up
	walk_up
	walk_up
	walk_right
	walk_right
	step_end

MtChimney_Movement_ArchieExitNorth:
	walk_left
	walk_left
	walk_down
	walk_down
	walk_down
	walk_down
	walk_down
	walk_down
	walk_down
	step_end

MtChimney_Movement_Unused1:
	walk_down
	walk_down
	walk_down
	walk_down
	walk_down
	walk_left
	walk_left
	walk_down
	walk_down
	walk_down
	walk_down
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	walk_down
	step_end

MtChimney_Movement_Unused2:
	walk_down
	walk_down
	walk_down
	walk_down
	walk_left
	walk_left
	walk_left
	walk_down
	step_end

MtChimney_Movement_Unused3:
	walk_right
	walk_down
	walk_down
	walk_down
	walk_down
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	walk_down
	walk_down
	walk_down
	walk_down
	step_end

MtChimney_Movement_Unused4:
	walk_fast_down
	walk_fast_down
	walk_fast_down
	walk_fast_down
	walk_fast_down
	walk_fast_down
	walk_fast_down
	walk_fast_down
	walk_fast_down
	walk_left
	walk_left
	walk_down
	walk_down
	walk_down
	walk_left
	walk_left
	walk_down
	walk_down
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	walk_down
	step_end

MtChimney_Movement_Unused5:
	delay_16
	delay_16
	delay_16
	walk_down
	walk_down
	walk_down
	walk_left
	walk_left
	walk_left
	walk_down
	step_end

MtChimney_Movement_Unused6:
	delay_16
	walk_left
	walk_down
	walk_down
	walk_down
	walk_down
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	walk_down
	walk_down
	walk_down
	walk_down
	step_end

MtChimney_Movement_Unused7:
	delay_16
	walk_left
	walk_left
	walk_down
	walk_down
	walk_down
	walk_left
	walk_left
	walk_down
	walk_down
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	walk_down
	step_end

MtChimney_Movement_Unused8:
	delay_16
	walk_down
	walk_left
	walk_left
	walk_left
	walk_left
	walk_in_place_faster_down
	step_end

MtChimney_Movement_Unused9:
	walk_down
	walk_down
	walk_down
	walk_down
	walk_left
	walk_left
	walk_left
	walk_left
	walk_left
	walk_down
	walk_down
	walk_down
	walk_down
	step_end

MtChimney_Movement_Unused10:
	walk_down
	step_end

MtChimney_Movement_Unused11:
	walk_down
	walk_down
	walk_down
	walk_down
	walk_down
	walk_down
	walk_down
	step_end

MtChimney_Movement_Unused12:
	delay_16
	delay_16
	walk_in_place_faster_left
	delay_16
	walk_down
	walk_down
	walk_down
	walk_down
	walk_down
	step_end

MtChimney_Movement_Unused13:
	delay_16
	delay_16
	delay_16
	delay_16
	delay_16
	delay_16
	walk_in_place_faster_left
	delay_16
	walk_down
	walk_down
	step_end

MtChimney_Movement_Unused14:
	lock_facing_direction
	walk_fast_left
	unlock_facing_direction
	face_right
	step_end

MtChimney_Movement_Unused15:
	walk_left
	walk_in_place_faster_right
	delay_16
	step_end

MtChimney_EventScript_BusyAquaGrunt1::
	msgbox MtChimney_Text_MagmaOutnumbersUs, MSGBOX_SIGN
	end

MtChimney_EventScript_BusyAquaGrunt2::
	msgbox MtChimney_Text_LessHabitatForWaterPokemon, MSGBOX_SIGN
	end

MtChimney_EventScript_BusyAquaGrunt3::
	msgbox MtChimney_Text_MagmasNameSimilar, MSGBOX_SIGN
	end

MtChimney_EventScript_Tabitha::
	trainerbattle_single TRAINER_TABITHA_MT_CHIMNEY, MtChimney_Text_TabithaIntro, MtChimney_Text_TabithaDefeat
	msgbox MtChimney_Text_TabithaPostBattle, MSGBOX_AUTOCLOSE
	end

MtChimney_EventScript_Grunt2::
	trainerbattle_single TRAINER_GRUNT_MT_CHIMNEY_2, MtChimney_Text_Grunt2Intro, MtChimney_Text_Grunt2Defeat
	msgbox MtChimney_Text_Grunt2PostBattle, MSGBOX_AUTOCLOSE
	end

MtChimney_EventScript_BusyMagmaGrunt1::
	msgbox MtChimney_Text_TeamAquaAlwaysMessingWithPlans, MSGBOX_SIGN
	end

MtChimney_EventScript_BusyMagmaGrunt2::
	msgbox MtChimney_Text_MeteoritesPackAmazingPower, MSGBOX_SIGN
	end

MtChimney_EventScript_BusyMagmaGrunt3::
	msgbox MtChimney_Text_YouBetterNotMessWithUs, MSGBOX_SIGN
	end

MtChimney_EventScript_BusyMagmaGrunt4::
	msgbox MtChimney_Text_AquasNameSimilar, MSGBOX_SIGN
	end

MtChimney_EventScript_BusyMagmaGrunt5::
	msgbox MtChimney_Text_DouseThemInFire, MSGBOX_SIGN
	end

MtChimney_EventScript_BusyMagmaGrunt6::
	msgbox MtChimney_Text_KeepMakingMoreLand, MSGBOX_SIGN
	end

MtChimney_EventScript_MagmaPoochyena::
	msgbox MtChimney_Text_Bufoh, MSGBOX_SIGN
	end

MtChimney_EventScript_AquaPoochyena::
	msgbox MtChimney_Text_Bushaa, MSGBOX_SIGN
	end

MtChimney_EventScript_MeteoriteMachine::
	lockall
	goto_if_unset FLAG_DEFEATED_EVIL_TEAM_MT_CHIMNEY, MtChimney_EventScript_MachineOn
	goto_if_set FLAG_RECEIVED_METEORITE, MtChimney_EventScript_MachineOff
	msgbox MtChimney_Text_RemoveTheMeteorite, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, NO, MtChimney_EventScript_LeaveMeteoriteAlone
	msgbox MtChimney_Text_PlayerRemovedMeteorite, MSGBOX_DEFAULT
	giveitem ITEM_METEORITE
	setflag FLAG_RECEIVED_METEORITE
	releaseall
	end

MtChimney_EventScript_LeaveMeteoriteAlone::
	msgbox MtChimney_Text_PlayerLeftMeteorite, MSGBOX_DEFAULT
	releaseall
	end

MtChimney_EventScript_MachineOff::
	msgbox MtChimney_Text_MachineMakesNoResponse, MSGBOX_DEFAULT
	releaseall
	end

MtChimney_EventScript_MachineOn::
	msgbox MtChimney_Text_MeteoriteFittedOnMachine, MSGBOX_DEFAULT
	releaseall
	end

MtChimney_EventScript_RouteSign::
	msgbox MtChimney_Text_RouteSign, MSGBOX_SIGN
	end

MtChimney_EventScript_Shelby::
	trainerbattle_single TRAINER_SHELBY_1, MtChimney_Text_ShelbyIntro, MtChimney_Text_ShelbyDefeat, MtChimney_EventScript_DefeatedShelby
	specialvar VAR_RESULT, ShouldTryRematchBattle
	goto_if_eq VAR_RESULT, TRUE, MtChimney_EventScript_RematchShelby
	msgbox MtChimney_Text_ShelbyPostBattle, MSGBOX_DEFAULT
	release
	end

MtChimney_EventScript_DefeatedShelby::
	special PlayerFaceTrainerAfterBattle
	waitmovement 0
	msgbox MtChimney_Text_ShelbyRegister, MSGBOX_DEFAULT
	register_matchcall TRAINER_SHELBY_1
	release
	end

MtChimney_EventScript_RematchShelby::
	trainerbattle_rematch TRAINER_SHELBY_1, MtChimney_Text_ShelbyRematchIntro, MtChimney_Text_ShelbyRematchDefeat
	msgbox MtChimney_Text_ShelbyPostRematch, MSGBOX_AUTOCLOSE
	end

MtChimney_EventScript_Melissa::
	trainerbattle_single TRAINER_MELISSA, MtChimney_Text_MelissaIntro, MtChimney_Text_MelissaDefeat
	msgbox MtChimney_Text_MelissaPostBattle, MSGBOX_AUTOCLOSE
	end

MtChimney_EventScript_Sheila::
	trainerbattle_single TRAINER_SHEILA, MtChimney_Text_SheilaIntro, MtChimney_Text_SheilaDefeat
	msgbox MtChimney_Text_SheilaPostBattle, MSGBOX_AUTOCLOSE
	end

MtChimney_EventScript_Shirley::
	trainerbattle_single TRAINER_SHIRLEY, MtChimney_Text_ShirleyIntro, MtChimney_Text_ShirleyDefeat
	msgbox MtChimney_Text_ShirleyPostBattle, MSGBOX_AUTOCLOSE
	end

MtChimney_EventScript_Grunt1::
	trainerbattle_single TRAINER_GRUNT_MT_CHIMNEY_1, MtChimney_Text_Grunt1Intro, MtChimney_Text_Grunt1Defeat
	msgbox MtChimney_Text_Grunt1PostBattle, MSGBOX_AUTOCLOSE
	end

MtChimney_EventScript_Sawyer::
	trainerbattle_single TRAINER_SAWYER_1, MtChimney_Text_SawyerIntro, MtChimney_Text_SawyerDefeat, MtChimney_EventScript_SawyerDefeated
	specialvar VAR_RESULT, ShouldTryRematchBattle
	goto_if_eq VAR_RESULT, TRUE, MtChimney_EventScript_SawyerRematch
	msgbox MtChimney_Text_SawyerPostBattle, MSGBOX_DEFAULT
	release
	end

MtChimney_EventScript_SawyerDefeated::
	special PlayerFaceTrainerAfterBattle
	waitmovement 0
	msgbox MtChimney_Text_SawyerRegister, MSGBOX_DEFAULT
	register_matchcall TRAINER_SAWYER_1
	release
	end

MtChimney_EventScript_SawyerRematch::
	trainerbattle_rematch TRAINER_SAWYER_1, MtChimney_Text_SawyerRematchIntro, MtChimney_Text_SawyerRematchDefeat
	msgbox MtChimney_Text_SawyerPostRematch, MSGBOX_AUTOCLOSE
	end

MtChimney_Text_MeteoriteWillActivateVolcano:
	.string "The METEORITE goes here.\pThe mountain goes on high.\pThen we leave the sea spread out until\nit's dry.$"

MtChimney_Text_MaxieIntro:
	.string "MAXIE: Don't lean on that. It's the\ntemperature.\pARCHIE wants to bring the sea indoors.\nHave you ever carried water up stairs?\pWe dry it first. Fold it. Carry it in. Add\nwater when we get there.\pGROUDON used to do this sort of thing.\nIt's asleep under the mountain.\pUntil it wakes up, we're using the\nmountain itself.\pNow move. You're standing in the\ndraught.$"

MtChimney_Text_MaxieDefeat:
	.string "You've knocked it onto defrost.$"

MtChimney_Text_MaxieYouHaventSeenLastOfMagma:
	.string "MAXIE: Fine. Keep your damp sea.\pI'll find the ORB and wake GROUDON\nproperly.\pIt won't need an extension lead.$"

MtChimney_Text_TabithaIntro:
	.string "The METEORITE is installed.\pI've checked the volcano for pockets.\nThere was a man in one.$"

MtChimney_Text_TabithaDefeat:
	.string "I should have taken that man out.$"

MtChimney_Text_TabithaPostBattle:
	.string "BOSS! Start it!\pThe coast's still dripping!$"

MtChimney_Text_Grunt2Intro:
	.string "I've promised my mum dry sand.\pAll the beach sand's got sea in it.$"

MtChimney_Text_Grunt2Defeat:
	.string "She'll have to use the old sand.$"

MtChimney_Text_Grunt2PostBattle:
	.string "She keeps it in a biscuit tin.\pWe don't have visitors twice.$"

MtChimney_Text_Grunt1Intro:
	.string "When the sea dries up, I'm having the\nmiddle.\pNobody can knock on your wall in the\nmiddle.$"

MtChimney_Text_Grunt1Defeat:
	.string "Someone's already there, aren't they?$"

MtChimney_Text_Grunt1PostBattle:
	.string "I'll take a corner.\pDoes the sea have corners?$"

MtChimney_Text_TeamAquaAlwaysMessingWithPlans:
	.string "AQUA keeps putting water on things\nwe've dried.\pThey call it first aid.$"

MtChimney_Text_MeteoritesPackAmazingPower:
	.string "Space rocks stay hot because there's\nno windows in space.$"

MtChimney_Text_YouBetterNotMessWithUs:
	.string "We're waking GROUDON.\pApparently you have to let it warm up\nbefore you ask for anything.$"

MtChimney_Text_AquasNameSimilar:
	.string "They've brought buckets.\pWe've brought a volcano.\pI think we're dressed for different\njobs.$"

MtChimney_Text_DouseThemInFire:
	.string "Turn it up!\pMy socks are still soft!$"

MtChimney_Text_KeepMakingMoreLand:
	.string "It's working.\pThis bit was wet when I spat on it.$"

MtChimney_Text_Bufoh:
	.string "I've breathed a hot.$"

MtChimney_Text_ArchieGoStopTeamMagma:
	.string "ARCHIE: {PLAYER}! Get to MAXIE!\pHe's using the METEORITE to turn the\nvolcano into a tumble dryer.\pIt hasn't got a door. Everything will\ncome out at once!$"

MtChimney_Text_ArchieIHaveMyHandsFull:
	.string "ARCHIE: I'd go myself, but these three\nkeep taking turns.\pOne of them's just having lunch. I can't\ntell which.$"

MtChimney_Text_ArchieThankYou:
	.string "ARCHIE: You've stopped it. Good.\pThe sea stays wet. We bring it indoors\nas it is.\pI'll need KYOGRE. It knows how to pick\nthe whole thing up.\pYou look tired. Go down JAGGED PASS to\nLAVARIDGE. I'll do the next bit.$"

MtChimney_Text_MagmaOutnumbersUs:
	.string "There's three of them for every me.\pI've checked twice. Still one me.$"

MtChimney_Text_LessHabitatForWaterPokemon:
	.string "If the sea dries, where do the fish go?\pMAXIE says a bowl. He hasn't seen how\nmany fish.$"

MtChimney_Text_MagmasNameSimilar:
	.string "They keep calling us MAGMA.\pI'm visibly wet.$"

MtChimney_Text_Bushaa:
	.string "I've swallowed some mountain.$"

MtChimney_Text_LavaCookiesJust200:
	.string "LAVA COOKIES. ¥200 each.\pI take the lava out before I sell them.$"

MtChimney_Text_ThankYouDear:
	.string "There you are. Bite the cooled side.$"

MtChimney_Text_YouveNotGotTheMoney:
	.string "Not enough money, dear.\pThe mountain doesn't give change.$"

MtChimney_Text_OhFineThen:
	.string "Suit yourself. It'll still be a biscuit\nlater.$"

MtChimney_Text_MeteoriteFittedOnMachine:
	.string "A METEORITE powers the volcano's new\ncontrol panel.\pThe dial reads: SEA, DELICATES, TOWELS.$"

MtChimney_Text_RemoveTheMeteorite:
	.string "The dryer has stopped. The METEORITE\nis still fitted.\pRemove it?$"

MtChimney_Text_PlayerRemovedMeteorite:
	.string "{PLAYER} removed the METEORITE.\pThe mountain made a small clicking\nnoise.$"

MtChimney_Text_PlayerLeftMeteorite:
	.string "{PLAYER} left the METEORITE alone.\pIt still has some sky in it.$"

MtChimney_Text_MachineMakesNoResponse:
	.string "The machine is off.\pA single sock hangs from the vent.$"

MtChimney_Text_RouteSign:
	.string "{DOWN_ARROW} JAGGED PATH\n"
	.string "LAVARIDGE TOWN AHEAD$"

MtChimney_Text_ShelbyIntro:
	.string "I've had my bones softened in the hot\nsprings.\pWatch this elbow.$"

MtChimney_Text_ShelbyDefeat:
	.string "That's too much elbow.$"

MtChimney_Text_ShelbyPostBattle:
	.string "I'll have to cool them on a windowsill.\pCan't go home bending like this.$"

MtChimney_Text_ShelbyRegister:
	.string "Give me your number.\pIf my knees set wrong, I'll need someone\nto turn me round.$"

MtChimney_Text_ShelbyRematchIntro:
	.string "They've set.\pI can only kneel east, but that's where\nmost things are.$"

MtChimney_Text_ShelbyRematchDefeat:
	.string "I'm facing the wrong way again.$"

MtChimney_Text_ShelbyPostRematch:
	.string "Your bones are still quite sharp.\pGive it time.$"

MtChimney_Text_MelissaIntro:
	.string "The mountain's breathing on me.\pI've asked it to stop.$"

MtChimney_Text_MelissaDefeat:
	.string "It's doing it through its nose now.$"

MtChimney_Text_MelissaPostBattle:
	.string "Volcanoes have terrible manners.\pThey come up through the floor without\nknocking.$"

MtChimney_Text_SheilaIntro:
	.string "I walked all the way up here.\pThe cable car was following me. I don't\ntrust it.$"

MtChimney_Text_SheilaDefeat:
	.string "It's still watching.$"

MtChimney_Text_SheilaPostBattle:
	.string "I'm buying some LAVA COOKIES before I\ngo.\pIf the cable car comes near me, I'll\nthrow one.$"

MtChimney_Text_ShirleyIntro:
	.string "I've left my cold in the hot springs.\pSomeone else can have it.$"

MtChimney_Text_ShirleyDefeat:
	.string "It's come back up the hill.$"

MtChimney_Text_ShirleyPostBattle:
	.string "I recognise this shiver.\pIt's mine. It's got a little pause in the\nmiddle.$"

MtChimney_Text_SawyerIntro:
	.string "This mountain is still cooking.\pYou're not supposed to stand on food\nwhile it's cooking.$"

MtChimney_Text_SawyerDefeat:
	.string "I can smell my boots.$"

MtChimney_Text_SawyerPostBattle:
	.string "I'll go down to LAVARIDGE.\pHave a soak. See if my toes come off the\nsole.$"

MtChimney_Text_SawyerRegister:
	.string "I'll put you in my POKéNAV.\pUnder mountain people. You're the\nsecond one with a face.$"

MtChimney_Text_SawyerRematchIntro:
	.string "My boots are done.\pI'm keeping them on so the gravel\ndoesn't get into the flavour.$"

MtChimney_Text_SawyerRematchDefeat:
	.string "I've gone tender.$"

MtChimney_Text_SawyerPostRematch:
	.string "The hot spring's down in LAVARIDGE.\pDon't bring a spoon. They check.$"

