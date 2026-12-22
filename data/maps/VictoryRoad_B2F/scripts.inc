VictoryRoad_B2F_MapScripts::
	.byte 0

VictoryRoad_B2F_EventScript_Vito::
	trainerbattle_single TRAINER_VITO, VictoryRoad_B2F_Text_VitoIntro, VictoryRoad_B2F_Text_VitoDefeat
	msgbox VictoryRoad_B2F_Text_VitoPostBattle, MSGBOX_AUTOCLOSE
	end

VictoryRoad_B2F_EventScript_Owen::
	trainerbattle_single TRAINER_OWEN, VictoryRoad_B2F_Text_OwenIntro, VictoryRoad_B2F_Text_OwenDefeat
	msgbox VictoryRoad_B2F_Text_OwenPostBattle, MSGBOX_AUTOCLOSE
	end

VictoryRoad_B2F_EventScript_Caroline::
	trainerbattle_single TRAINER_CAROLINE, VictoryRoad_B2F_Text_CarolineIntro, VictoryRoad_B2F_Text_CarolineDefeat
	msgbox VictoryRoad_B2F_Text_CarolinePostBattle, MSGBOX_AUTOCLOSE
	end

VictoryRoad_B2F_EventScript_Julie::
	trainerbattle_single TRAINER_JULIE, VictoryRoad_B2F_Text_JulieIntro, VictoryRoad_B2F_Text_JulieDefeat
	msgbox VictoryRoad_B2F_Text_JuliePostBattle, MSGBOX_AUTOCLOSE
	end

VictoryRoad_B2F_EventScript_Felix::
	trainerbattle_single TRAINER_FELIX, VictoryRoad_B2F_Text_FelixIntro, VictoryRoad_B2F_Text_FelixDefeat
	msgbox VictoryRoad_B2F_Text_FelixPostBattle, MSGBOX_AUTOCLOSE
	end

VictoryRoad_B2F_EventScript_Dianne::
	trainerbattle_single TRAINER_DIANNE, VictoryRoad_B2F_Text_DianneIntro, VictoryRoad_B2F_Text_DianneDefeat
	msgbox VictoryRoad_B2F_Text_DiannePostBattle, MSGBOX_AUTOCLOSE
	end

VictoryRoad_B2F_Text_VitoIntro:
	.string "I've beaten everyone in my family.\pIncluding the portrait in the hall. That\nwas a difficult afternoon.$"

VictoryRoad_B2F_Text_VitoDefeat:
	.string "Grandad would have enjoyed that.$"

VictoryRoad_B2F_Text_VitoPostBattle:
	.string "I'll go home and train some more.\pThe portrait's been asking for a\nrematch.$"

VictoryRoad_B2F_Text_OwenIntro:
	.string "Someone from PETALBURG's been getting\nthrough here.\pWALLY, I think. Very polite. Asked a rock\nto excuse him.$"

VictoryRoad_B2F_Text_OwenDefeat:
	.string "You're another one.$"

VictoryRoad_B2F_Text_OwenPostBattle:
	.string "How many of you are coming?\pI'll need more chairs.\pI'll need a first chair.$"

VictoryRoad_B2F_Text_CarolineIntro:
	.string "You look tired.\pSit down in your mind. Keep the rest of\nyou standing.$"

VictoryRoad_B2F_Text_CarolineDefeat:
	.string "I sat down in the wrong bit.$"

VictoryRoad_B2F_Text_CarolinePostBattle:
	.string "Check your team before the LEAGUE. It's\na long challenge.\pDon't let excitement do your counting.$"

VictoryRoad_B2F_Text_JulieIntro:
	.string "Eight BADGES doesn't make you\nCHAMPION.\pI've got eight buttons. They barely\nmake me dressed.$"

VictoryRoad_B2F_Text_JulieDefeat:
	.string "One's come off.$"

VictoryRoad_B2F_Text_JuliePostBattle:
	.string "Look at your BADGES. Remember who you\nbeat.\pThen stop looking at them. There's a\nwall there.$"

VictoryRoad_B2F_Text_FelixIntro:
	.string "My stomach thinks we're already at the\nLEAGUE.\pI'm trying to explain the stairs.$"

VictoryRoad_B2F_Text_FelixDefeat:
	.string "It's not listening.$"

VictoryRoad_B2F_Text_FelixPostBattle:
	.string "I've got nerves in places I didn't know\nI had places.\pOne of my socks feels worried.$"

VictoryRoad_B2F_Text_DianneIntro:
	.string "Everyone in this cave wants to be\nCHAMPION.\pExcept that rock. It wants to be nearer\nthe water.$"

VictoryRoad_B2F_Text_DianneDefeat:
	.string "You've got a chance.$"

VictoryRoad_B2F_Text_DiannePostBattle:
	.string "Keep going. I'll stay here a bit.\pI want to see if the rock manages it.$"

