Route114_LanettesHouse_MapScripts::
	map_script MAP_SCRIPT_ON_TRANSITION, Route114_LanettesHouse_OnTransition
	.byte 0

Route114_LanettesHouse_OnTransition:
	setflag FLAG_LANDMARK_LANETTES_HOUSE
	end

Route114_LanettesHouse_EventScript_Lanette::
	lock
	faceplayer
	goto_if_set FLAG_RECEIVED_DOLL_LANETTE, Route114_LanettesHouse_EventScript_OfferAdvice
	setflag FLAG_SYS_PC_LANETTE
	msgbox Route114_LanettesHouse_Text_EverythingClutteredKeepThis, MSGBOX_DEFAULT
	givedecoration DECOR_LOTAD_DOLL
	goto_if_eq VAR_RESULT, FALSE, Common_EventScript_ShowNoRoomForDecor
	setflag FLAG_RECEIVED_DOLL_LANETTE
	release
	end

Route114_LanettesHouse_EventScript_OfferAdvice::
	msgbox Route114_LanettesHouse_Text_OrganizeYourBoxes, MSGBOX_DEFAULT
	release
	end

Route114_LanettesHouse_EventScript_Notebook::
	lockall
	msgbox Route114_LanettesHouse_Text_ResearchNotesPage1, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, YES, Route114_LanettesHouse_EventScript_NotebookPage2
	msgbox Route114_LanettesHouse_Text_ClosedTheNotebook, MSGBOX_DEFAULT
	releaseall
	end

Route114_LanettesHouse_EventScript_NotebookPage2::
	msgbox Route114_LanettesHouse_Text_ResearchNotesPage2, MSGBOX_YESNO
	call_if_eq VAR_RESULT, YES, Route114_LanettesHouse_EventScript_NotebookPage3
	releaseall
	end

Route114_LanettesHouse_EventScript_NotebookPage3::
	msgbox Route114_LanettesHouse_Text_ResearchNotesPage3, MSGBOX_DEFAULT
	return

Route114_LanettesHouse_EventScript_PC::
	msgbox Route114_LanettesHouse_Text_EmailFromBill, MSGBOX_SIGN
	end

Route114_LanettesHouse_Text_EverythingClutteredKeepThis:
	.string "LANETTE: {PLAYER}! Mind the floor.\nThere's only a little of it showing.\pI design storage systems. This room\nisn't one of them.\pTake this. Now there's slightly more\nfloor.$"

Route114_LanettesHouse_Text_OrganizeYourBoxes:
	.string "Name your BOXES so you know where your\nPOKéMON are.\pBOX 1 is a position. It tells you very\nlittle about who's angry in it.$"

Route114_LanettesHouse_Text_ResearchNotesPage1:
	.string "LANETTE's notes.\pThirty POKéMON per BOX. Four hundred\nand twenty in total.\pDo not tell the BOXES how many are in\nthe other BOXES.\pKeep reading?$"

Route114_LanettesHouse_Text_ResearchNotesPage2:
	.string "Add markings to help organise POKéMON.\nAllow BOX names and wallpaper to be\pchanged.\pSomeone has requested wallpaper with\nless eye contact.\pKeep reading?$"

Route114_LanettesHouse_Text_ResearchNotesPage3:
	.string "Newly stored POKéMON go to the last BOX\ninspected. If full, they go to the next\pBOX with space.\pThis is more reliable than asking them\nto remember an address.$"

Route114_LanettesHouse_Text_ClosedTheNotebook:
	.string "{PLAYER} closed the notebook.$"

Route114_LanettesHouse_Text_EmailFromBill:
	.string "An e-mail from BILL.\pLANETTE, the Storage System works\nbeautifully.\pI put a POKéMON in and it was still there\nlater.\pPlease continue doing whatever\nprevents it becoming a chair.\pBILL$"

