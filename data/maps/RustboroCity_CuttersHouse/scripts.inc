RustboroCity_CuttersHouse_MapScripts::
	.byte 0

RustboroCity_CuttersHouse_EventScript_Cutter::
	lock
	faceplayer
	goto_if_set FLAG_RECEIVED_HM_CUT, RustboroCity_CuttersHouse_EventScript_ExplainCut
	msgbox RustboroCity_CuttersHouse_Text_YouCanPutThisHMToGoodUse, MSGBOX_DEFAULT
	giveitem ITEM_HM_CUT
	setflag FLAG_RECEIVED_HM_CUT
	msgbox RustboroCity_CuttersHouse_Text_ExplainCut, MSGBOX_DEFAULT
	release
	end

RustboroCity_CuttersHouse_EventScript_ExplainCut::
	msgbox RustboroCity_CuttersHouse_Text_ExplainCut, MSGBOX_DEFAULT
	release
	end

RustboroCity_CuttersHouse_EventScript_Lass::
	msgbox RustboroCity_CuttersHouse_Text_DadHelpedClearLandOfTrees, MSGBOX_NPC
	end

RustboroCity_CuttersHouse_Text_YouCanPutThisHMToGoodUse:
	.string "I used to cut down trees for a living.\pYou can tell how old a tree is by asking\nit. The rings are private.\pHere. You can have CUT.$"

RustboroCity_CuttersHouse_Text_ExplainCut:
	.string "Teach CUT to a POKéMON. With the STONE\nBADGE, you can cut the small trees\pblocking paths.\pHMs can be used more than once.\pTrees can't.$"

RustboroCity_CuttersHouse_Text_DadHelpedClearLandOfTrees:
	.string "Dad cleared the trees when they built\nRUSTBORO.\pOne of them was the mayor. They kept\npaying it for six months.$"

