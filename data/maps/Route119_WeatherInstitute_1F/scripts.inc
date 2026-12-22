Route119_WeatherInstitute_1F_MapScripts::
	map_script MAP_SCRIPT_ON_TRANSITION, Route119_WeatherInstitute_1F_OnTransition
	.byte 0

Route119_WeatherInstitute_1F_OnTransition:
	call_if_eq VAR_WEATHER_INSTITUTE_STATE, 0, Route119_WeatherInstitute_1F_EventScript_SetLittleBoyPos
	end

Route119_WeatherInstitute_1F_EventScript_SetLittleBoyPos::
	setobjectxyperm LOCALID_WEATHER_INSTITUTE_LITTLE_BOY, 0, 5
	setobjectmovementtype LOCALID_WEATHER_INSTITUTE_LITTLE_BOY, MOVEMENT_TYPE_FACE_RIGHT
	return

Route119_WeatherInstitute_1F_EventScript_LittleBoy::
	lock
	faceplayer
	special GetPlayerBigGuyGirlString
	goto_if_eq VAR_WEATHER_INSTITUTE_STATE, 0, Route119_WeatherInstitute_1F_EventScript_LittleBoyTeamAquaHere
	msgbox Route119_WeatherInstitute_1F_Text_WowYoureStrong, MSGBOX_DEFAULT
	release
	end

Route119_WeatherInstitute_1F_EventScript_LittleBoyTeamAquaHere::
	msgbox Route119_WeatherInstitute_1F_Text_EveryoneWentUpstairs, MSGBOX_DEFAULT
	release
	end

Route119_WeatherInstitute_1F_EventScript_InstituteWorker1::
	lock
	faceplayer
	goto_if_unset FLAG_SYS_GAME_CLEAR, Route119_WeatherInstitute_1F_EventScript_StudyingRain
	setvar VAR_0x8004, 0
	call_if_set FLAG_DEFEATED_KYOGRE, Route119_WeatherInstitute_1F_EventScript_LegendaryDefeated
	call_if_set FLAG_DEFEATED_GROUDON, Route119_WeatherInstitute_1F_EventScript_LegendaryDefeated
	goto_if_eq VAR_0x8004, 2, Route119_WeatherInstitute_1F_EventScript_StudyingRain  @ Both defeated
	msgbox Route119_WeatherInstitute_1F_Text_NoticingAbnormalWeather, MSGBOX_DEFAULT
	release
	end

Route119_WeatherInstitute_1F_EventScript_LegendaryDefeated::
	addvar VAR_0x8004, 1
	return

Route119_WeatherInstitute_1F_EventScript_StudyingRain::
	msgbox Route119_WeatherInstitute_1F_Text_ProfStudyingRain, MSGBOX_DEFAULT
	release
	end

Route119_WeatherInstitute_1F_EventScript_InstituteWorker2::
	msgbox Route119_WeatherInstitute_1F_Text_WhatWereAquasUpTo, MSGBOX_NPC
	end

Route119_WeatherInstitute_1F_EventScript_Bed::
	lockall
	msgbox Route119_WeatherInstitute_1F_Text_TakeRestInBed, MSGBOX_DEFAULT
	closemessage
	call Common_EventScript_OutOfCenterPartyHeal
	releaseall
	end

Route119_WeatherInstitute_1F_EventScript_Grunt1::
	trainerbattle_single TRAINER_GRUNT_WEATHER_INST_1, Route119_WeatherInstitute_1F_Text_Grunt1Intro, Route119_WeatherInstitute_1F_Text_Grunt1Defeat
	msgbox Route119_WeatherInstitute_1F_Text_Grunt1PostBattle, MSGBOX_AUTOCLOSE
	end

Route119_WeatherInstitute_1F_EventScript_Grunt4::
	trainerbattle_single TRAINER_GRUNT_WEATHER_INST_4, Route119_WeatherInstitute_1F_Text_Grunt4Intro, Route119_WeatherInstitute_1F_Text_Grunt4Defeat
	msgbox Route119_WeatherInstitute_1F_Text_Grunt4PostBattle, MSGBOX_AUTOCLOSE
	end

Route119_WeatherInstitute_1F_Text_Grunt1Intro:
	.string "ARCHIE wants a test cloud for the\nindoor sea.\pSmall enough to fit through a door.\nAngry enough to be weather.$"

Route119_WeatherInstitute_1F_Text_Grunt1Defeat:
	.string "That's put rain in my plans.$"

Route119_WeatherInstitute_1F_Text_Grunt1PostBattle:
	.string "We asked for a cloud. They showed us a\nPOKéMON.\pScience is getting very difficult to\nsteal.$"

Route119_WeatherInstitute_1F_Text_Grunt4Intro:
	.string "Stop.\pAre you carrying any unlicensed\ndrizzle?$"

Route119_WeatherInstitute_1F_Text_Grunt4Defeat:
	.string "I'll take that as no.$"

Route119_WeatherInstitute_1F_Text_Grunt4PostBattle:
	.string "I'm going to lie down in that bed.\pSomeone else can be in charge of damp.$"

Route119_WeatherInstitute_1F_Text_EveryoneWentUpstairs:
	.string "Everyone went upstairs while I was\nasleep.\pI woke up and the whole day had moved\none floor.$"

Route119_WeatherInstitute_1F_Text_WowYoureStrong:
	.string "You beat them.\pI tried telling them we were closed.\nThey stole the OPEN sign.$"

Route119_WeatherInstitute_1F_Text_ProfStudyingRain:
	.string "The PROFESSOR studies rain.\pHe can tell whether it's been raining\nbefore it hits the ground.\pYears of training.$"

Route119_WeatherInstitute_1F_Text_NoticingAbnormalWeather:
	.string "We study HOENN's weather upstairs.\pLately we've measured sudden droughts\nand downpours.\pSomeone keeps writing indoor trial next\nto the readings. None of us wrote it.$"

Route119_WeatherInstitute_1F_Text_WhatWereAquasUpTo:
	.string "Thank you for stopping AQUA.\pThey asked whether CASTFORM could rain\npolitely on a carpet.\pWe don't test that.$"

Route119_WeatherInstitute_1F_Text_TakeRestInBed:
	.string "A bed.\pFor a moment, the weather can happen to\nsomeone else.$"

