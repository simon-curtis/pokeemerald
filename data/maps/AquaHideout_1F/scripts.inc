AquaHideout_1F_MapScripts::
	.byte 0

@ The below two entrance guards give hints about what to do to progress the story
AquaHideout_1F_EventScript_HideoutEntranceGrunt1::
	lock
	faceplayer
	goto_if_set FLAG_GROUDON_AWAKENED_MAGMA_HIDEOUT, AquaHideout_1F_EventScript_SlateportHint1
	goto_if_set FLAG_RECEIVED_RED_OR_BLUE_ORB, AquaHideout_1F_EventScript_MagmaHideoutHint1
	msgbox AquaHideout_1F_Text_OurBossIsSnatchingSomething, MSGBOX_DEFAULT
	release
	end

AquaHideout_1F_EventScript_MagmaHideoutHint1::
	msgbox AquaHideout_1F_Text_WhereMightMagmaHideoutBe, MSGBOX_DEFAULT
	release
	end

AquaHideout_1F_EventScript_SlateportHint1::
	msgbox AquaHideout_1F_Text_BossWentToJackASubmarine, MSGBOX_DEFAULT
	release
	end

AquaHideout_1F_EventScript_HideoutEntranceGrunt2::
	lock
	faceplayer
	goto_if_set FLAG_GROUDON_AWAKENED_MAGMA_HIDEOUT, AquaHideout_1F_EventScript_SlateportHint2
	goto_if_set FLAG_RECEIVED_RED_OR_BLUE_ORB, AquaHideout_1F_EventScript_MagmaHideoutHint2
	msgbox AquaHideout_1F_Text_BossIsOnRoute122, MSGBOX_DEFAULT
	release
	end

AquaHideout_1F_EventScript_MagmaHideoutHint2::
	msgbox AquaHideout_1F_Text_TeamMagmaAtMtChimney, MSGBOX_DEFAULT
	release
	end

AquaHideout_1F_EventScript_SlateportHint2::
	msgbox AquaHideout_1F_Text_BossIsInSlateportCity, MSGBOX_DEFAULT
	release
	end

AquaHideout_1F_EventScript_Grunt1::
	trainerbattle_single TRAINER_GRUNT_AQUA_HIDEOUT_1, AquaHideout_1F_Text_Grunt1Intro, AquaHideout_1F_Text_Grunt1Defeat, AquaHideout_1F_EventScript_Grunt1Defeated
	msgbox AquaHideout_1F_Text_Grunt1PostBattle, MSGBOX_AUTOCLOSE
	end

AquaHideout_1F_EventScript_Grunt1Defeated::
	msgbox AquaHideout_1F_Text_Grunt1PostBattle, MSGBOX_DEFAULT
	release
	end

AquaHideout_1F_Text_OurBossIsSnatchingSomething:
	.string "ARCHIE's out getting something for the\nsea.\pHe's crossed off bucket. Underlined\nsomething else. Can't read it.$"

AquaHideout_1F_Text_WhereMightMagmaHideoutBe:
	.string "MAGMA have gone underground to fetch\ntheir heater.\pOurs just came in a box.$"

AquaHideout_1F_Text_BossWentToJackASubmarine:
	.string "He's stealing a submarine.\pThe carpet won't fit in a normal boat\nunless you fold the boat.$"

AquaHideout_1F_Text_BossIsOnRoute122:
	.string "MT. PYRE. ROUTE 122. That's where he's\ngone.\pTook flowers. Stole those as well.$"

AquaHideout_1F_Text_TeamMagmaAtMtChimney:
	.string "MAGMA are inside MT. CHIMNEY.\pApparently there's something down\nthere that can dry the entire sea.\pA towel, presumably.$"

AquaHideout_1F_Text_BossIsInSlateportCity:
	.string "ARCHIE's in SLATEPORT CITY. At the\nharbor.\pI'm supposed to keep that quiet. Come\ncloser next time.$"

AquaHideout_1F_Text_Grunt1Intro:
	.string "Wipe your feet.\pWe're having the whole sea in here and I\ndon't want mud on it.$"

AquaHideout_1F_Text_Grunt1Defeat:
	.string "You've brought outside in.$"

AquaHideout_1F_Text_Grunt1PostBattle:
	.string "All the fish will need slippers.\pThat's going to be my job. I can feel it.$"

