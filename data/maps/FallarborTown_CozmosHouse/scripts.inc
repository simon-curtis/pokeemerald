FallarborTown_CozmosHouse_MapScripts::
	.byte 0

FallarborTown_CozmosHouse_EventScript_ProfCozmo::
	lock
	faceplayer
	goto_if_set FLAG_RECEIVED_TM_RETURN, FallarborTown_CozmosHouse_EventScript_GaveMeteorite
	checkitem ITEM_METEORITE
	goto_if_eq VAR_RESULT, TRUE, FallarborTown_CozmosHouse_EventScript_PlayerHasMeteorite
	msgbox FallarborTown_CozmosHouse_Text_MeteoriteWillNeverBeMineNow, MSGBOX_DEFAULT
	release
	end

FallarborTown_CozmosHouse_EventScript_PlayerHasMeteorite::
	call_if_unset FLAG_TEMP_2, FallarborTown_CozmosHouse_EventScript_NoticeMeteorite
	call_if_set FLAG_TEMP_2, FallarborTown_CozmosHouse_EventScript_AskForMeteorite
	goto_if_eq VAR_RESULT, NO, FallarborTown_CozmosHouse_EventScript_DeclineGiveMeteorite
	msgbox FallarborTown_CozmosHouse_Text_PleaseUseThisTM, MSGBOX_DEFAULT
	giveitem ITEM_TM_RETURN
	goto_if_eq VAR_RESULT, FALSE, Common_EventScript_ShowBagIsFull
	setvar VAR_0x8004, ITEM_METEORITE
	call Common_EventScript_PlayerHandedOverTheItem
	setflag FLAG_RECEIVED_TM_RETURN
	msgbox FallarborTown_CozmosHouse_Text_ReallyGoingToHelpMyResearch, MSGBOX_DEFAULT
	release
	end

FallarborTown_CozmosHouse_EventScript_NoticeMeteorite::
	msgbox FallarborTown_CozmosHouse_Text_MeteoriteWillNeverBeMineNow, MSGBOX_DEFAULT
	msgbox FallarborTown_CozmosHouse_Text_IsThatMeteoriteMayIHaveIt, MSGBOX_YESNO
	return

FallarborTown_CozmosHouse_EventScript_AskForMeteorite::
	msgbox FallarborTown_CozmosHouse_Text_MayIHaveMeteorite, MSGBOX_YESNO
	return

FallarborTown_CozmosHouse_EventScript_DeclineGiveMeteorite::
	setflag FLAG_TEMP_2
	msgbox FallarborTown_CozmosHouse_Text_CrushedWithDisappointment, MSGBOX_DEFAULT
	release
	end

FallarborTown_CozmosHouse_EventScript_GaveMeteorite::
	msgbox FallarborTown_CozmosHouse_Text_ReallyGoingToHelpMyResearch, MSGBOX_DEFAULT
	release
	end

FallarborTown_CozmosHouse_EventScript_CozmosWife::
	lock
	faceplayer
	goto_if_set FLAG_RECEIVED_TM_RETURN, FallarborTown_CozmosHouse_EventScript_CozmoIsHappy
	goto_if_set FLAG_DEFEATED_EVIL_TEAM_MT_CHIMNEY, FallarborTown_CozmosHouse_EventScript_CozmoIsSad
	msgbox FallarborTown_CozmosHouse_Text_CozmoWentToMeteorFalls, MSGBOX_DEFAULT
	release
	end

FallarborTown_CozmosHouse_EventScript_CozmoIsSad::
	msgbox FallarborTown_CozmosHouse_Text_FeelSorryForCozmo, MSGBOX_DEFAULT
	release
	end

FallarborTown_CozmosHouse_EventScript_CozmoIsHappy::
	msgbox FallarborTown_CozmosHouse_Text_CozmoIsSoHappy, MSGBOX_DEFAULT
	release
	end

FallarborTown_CozmosHouse_Text_MeteoriteWillNeverBeMineNow:
	.string "COZMO: I told MAGMA where to find the\nMETEORITE.\pThey said it was for a drying\nexperiment. I assumed socks.\pNobody mentioned an ocean.$"

FallarborTown_CozmosHouse_Text_IsThatMeteoriteMayIHaveIt:
	.string "COZMO: The METEORITE! You got it back!\pMay I have it for my research? I'll\ntrade you this TM.\pI won't put it in anything larger than a\ncupboard.$"

FallarborTown_CozmosHouse_Text_PleaseUseThisTM:
	.string "COZMO: Thank you. Take the TM.\pIt contains RETURN. Seemed appropriate\nwhen I bought it.$"

FallarborTown_CozmosHouse_Text_ReallyGoingToHelpMyResearch:
	.string "COZMO: Now I can study the METEORITE.\pFind out where it came from. What it's\nmade of. Why it smells of warm sea.$"

FallarborTown_CozmosHouse_Text_CrushedWithDisappointment:
	.string "COZMO: All right. Keep it safe.\pDon't let anyone put a dial on it.$"

FallarborTown_CozmosHouse_Text_MayIHaveMeteorite:
	.string "COZMO: Would you trade that METEORITE\nfor my TM?\pI've cleared a space for it. The\ncupboard knows.$"

FallarborTown_CozmosHouse_Text_CozmoWentToMeteorFalls:
	.string "COZMO went to METEOR FALLS with TEAM\nMAGMA. Follow ROUTE 114 west and south.\pHe took his good rock bag. I knew it was\nserious.$"

FallarborTown_CozmosHouse_Text_FeelSorryForCozmo:
	.string "He's very upset about the METEORITE.\pI've offered him an ordinary rock, but\nhe can tell.$"

FallarborTown_CozmosHouse_Text_CozmoIsSoHappy:
	.string "He's happy now.\pHe's been showing the METEORITE where\neverything is.$"

