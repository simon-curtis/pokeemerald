GraniteCave_1F_MapScripts::
	.byte 0

GraniteCave_1F_EventScript_Hiker::
	lock
	faceplayer
	goto_if_set FLAG_RECEIVED_HM_FLASH, GraniteCave_1F_EventScript_ReceivedFlash
	msgbox GraniteCave_1F_Text_GetsDarkAheadHereYouGo, MSGBOX_DEFAULT
	giveitem ITEM_HM_FLASH
	setflag FLAG_RECEIVED_HM_FLASH
	msgbox GraniteCave_1F_Text_ExplainFlash, MSGBOX_DEFAULT
	release
	end

GraniteCave_1F_EventScript_ReceivedFlash::
	msgbox GraniteCave_1F_Text_ExplainFlash, MSGBOX_DEFAULT
	release
	end

GraniteCave_1F_Text_GetsDarkAheadHereYouGo:
	.string "STEVEN went further into the cave.\pHe asked if we had any older stones.\pIt's dark down there. Take this HM.$"

GraniteCave_1F_Text_ExplainFlash:
	.string "Teach FLASH to a POKéMON to light up\ncaves. You need DEWFORD's GYM BADGE to\puse it outside battle.\pDon't stare straight at the POKéMON.\nIt'll remember your face.$"

