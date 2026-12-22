VictoryRoad_B1F_MapScripts::
	.byte 0

VictoryRoad_B1F_EventScript_Samuel::
	trainerbattle_single TRAINER_SAMUEL, VictoryRoad_B1F_Text_SamuelIntro, VictoryRoad_B1F_Text_SamuelDefeat
	msgbox VictoryRoad_B1F_Text_SamuelPostBattle, MSGBOX_AUTOCLOSE
	end

VictoryRoad_B1F_EventScript_Shannon::
	trainerbattle_single TRAINER_SHANNON, VictoryRoad_B1F_Text_ShannonIntro, VictoryRoad_B1F_Text_ShannonDefeat
	msgbox VictoryRoad_B1F_Text_ShannonPostBattle, MSGBOX_AUTOCLOSE
	end

VictoryRoad_B1F_EventScript_Michelle::
	trainerbattle_single TRAINER_MICHELLE, VictoryRoad_B1F_Text_MichelleIntro, VictoryRoad_B1F_Text_MichelleDefeat
	msgbox VictoryRoad_B1F_Text_MichellePostBattle, MSGBOX_AUTOCLOSE
	end

VictoryRoad_B1F_EventScript_Mitchell::
	trainerbattle_single TRAINER_MITCHELL, VictoryRoad_B1F_Text_MitchellIntro, VictoryRoad_B1F_Text_MitchellDefeat
	msgbox VictoryRoad_B1F_Text_MitchellPostBattle, MSGBOX_AUTOCLOSE
	end

VictoryRoad_B1F_EventScript_Halle::
	trainerbattle_single TRAINER_HALLE, VictoryRoad_B1F_Text_HalleIntro, VictoryRoad_B1F_Text_HalleDefeat
	msgbox VictoryRoad_B1F_Text_HallePostBattle, MSGBOX_AUTOCLOSE
	end

VictoryRoad_B1F_Text_SamuelIntro:
	.string "I'm practising introducing myself to\nthe ELITE FOUR.\pHello. I'm a cave.\pNo.$"

VictoryRoad_B1F_Text_SamuelDefeat:
	.string "I've said it wrong again.$"

VictoryRoad_B1F_Text_SamuelPostBattle:
	.string "I'm SAMUEL. This is the cave.\pOne of us has to remember.$"

VictoryRoad_B1F_Text_ShannonIntro:
	.string "You need to trust your POKéMON.\pI let mine carry the map. It's eaten the\nnorth.$"

VictoryRoad_B1F_Text_ShannonDefeat:
	.string "We're south of something.$"

VictoryRoad_B1F_Text_ShannonPostBattle:
	.string "We've been together a long time.\pIt still looks at me before eating\nimportant paper. That's trust.$"

VictoryRoad_B1F_Text_MichelleIntro:
	.string "The LEAGUE's further on.\pThis is just the underneath of getting\nthere.$"

VictoryRoad_B1F_Text_MichelleDefeat:
	.string "You've got somewhere to be.$"

VictoryRoad_B1F_Text_MichellePostBattle:
	.string "Keep going.\pYour shoes can rest when you stop\nwearing them.$"

VictoryRoad_B1F_Text_MitchellIntro:
	.string "My POKéMON came to me in a dream.\pThen I woke up and bought the same one.$"

VictoryRoad_B1F_Text_MitchellDefeat:
	.string "It was better in the dream.$"

VictoryRoad_B1F_Text_MitchellPostBattle:
	.string "In the dream it could also drive.\pI've stopped letting this one try.$"

VictoryRoad_B1F_Text_HalleIntro:
	.string "Relax your shoulders.\pThey're nearly ears.$"

VictoryRoad_B1F_Text_HalleDefeat:
	.string "There. Much better.$"

VictoryRoad_B1F_Text_HallePostBattle:
	.string "It's still just you and your POKéMON.\pThe LEAGUE hasn't got a special kind of\nTuesday. You'll be all right.$"

