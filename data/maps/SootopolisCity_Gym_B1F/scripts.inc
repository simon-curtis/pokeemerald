SootopolisCity_Gym_B1F_MapScripts::
	.byte 0

SootopolisCity_Gym_B1F_EventScript_Andrea::
	trainerbattle_single TRAINER_ANDREA, SootopolisCity_Gym_B1F_Text_AndreaIntro, SootopolisCity_Gym_B1F_Text_AndreaDefeat
	msgbox SootopolisCity_Gym_B1F_Text_AndreaPostBattle, MSGBOX_AUTOCLOSE
	end

SootopolisCity_Gym_B1F_EventScript_Crissy::
	trainerbattle_single TRAINER_CRISSY, SootopolisCity_Gym_B1F_Text_CrissyIntro, SootopolisCity_Gym_B1F_Text_CrissyDefeat
	msgbox SootopolisCity_Gym_B1F_Text_CrissyPostBattle, MSGBOX_AUTOCLOSE
	end

SootopolisCity_Gym_B1F_EventScript_Brianna::
	trainerbattle_single TRAINER_BRIANNA, SootopolisCity_Gym_B1F_Text_BriannaIntro, SootopolisCity_Gym_B1F_Text_BriannaDefeat
	msgbox SootopolisCity_Gym_B1F_Text_BriannaPostBattle, MSGBOX_AUTOCLOSE
	end

SootopolisCity_Gym_B1F_EventScript_Connie::
	trainerbattle_single TRAINER_CONNIE, SootopolisCity_Gym_B1F_Text_ConnieIntro, SootopolisCity_Gym_B1F_Text_ConnieDefeat
	msgbox SootopolisCity_Gym_B1F_Text_ConniePostBattle, MSGBOX_AUTOCLOSE
	end

SootopolisCity_Gym_B1F_EventScript_Bridget::
	trainerbattle_single TRAINER_BRIDGET, SootopolisCity_Gym_B1F_Text_BridgetIntro, SootopolisCity_Gym_B1F_Text_BridgetDefeat
	msgbox SootopolisCity_Gym_B1F_Text_BridgetPostBattle, MSGBOX_AUTOCLOSE
	end

SootopolisCity_Gym_B1F_EventScript_Olivia::
	trainerbattle_single TRAINER_OLIVIA, SootopolisCity_Gym_B1F_Text_OliviaIntro, SootopolisCity_Gym_B1F_Text_OliviaDefeat
	msgbox SootopolisCity_Gym_B1F_Text_OliviaPostBattle, MSGBOX_AUTOCLOSE
	end

SootopolisCity_Gym_B1F_EventScript_Tiffany::
	trainerbattle_single TRAINER_TIFFANY, SootopolisCity_Gym_B1F_Text_TiffanyIntro, SootopolisCity_Gym_B1F_Text_TiffanyDefeat
	msgbox SootopolisCity_Gym_B1F_Text_TiffanyPostBattle, MSGBOX_AUTOCLOSE
	end

SootopolisCity_Gym_B1F_EventScript_Bethany::
	trainerbattle_single TRAINER_BETHANY, SootopolisCity_Gym_B1F_Text_BethanyIntro, SootopolisCity_Gym_B1F_Text_BethanyDefeat
	msgbox SootopolisCity_Gym_B1F_Text_BethanyPostBattle, MSGBOX_AUTOCLOSE
	end

SootopolisCity_Gym_B1F_EventScript_Annika::
	trainerbattle_single TRAINER_ANNIKA, SootopolisCity_Gym_B1F_Text_AnnikaIntro, SootopolisCity_Gym_B1F_Text_AnnikaDefeat
	msgbox SootopolisCity_Gym_B1F_Text_AnnikaPostBattle, MSGBOX_AUTOCLOSE
	end

SootopolisCity_Gym_B1F_EventScript_Daphne::
	trainerbattle_single TRAINER_DAPHNE, SootopolisCity_Gym_B1F_Text_DaphneIntro, SootopolisCity_Gym_B1F_Text_DaphneDefeat
	msgbox SootopolisCity_Gym_B1F_Text_DaphnePostBattle, MSGBOX_AUTOCLOSE
	end

SootopolisCity_Gym_B1F_Text_AndreaIntro:
	.string "You fell through the floor.\pWe call that an appointment.$"

SootopolisCity_Gym_B1F_Text_AndreaDefeat:
	.string "Your appointment is over.$"

SootopolisCity_Gym_B1F_Text_AndreaPostBattle:
	.string "Step on every ice tile once to open the\nstairs.\pTwice and you get another appointment.$"

SootopolisCity_Gym_B1F_Text_CrissyIntro:
	.string "JUAN is upstairs.\pWe are the consequences.$"

SootopolisCity_Gym_B1F_Text_CrissyDefeat:
	.string "A smaller consequence than expected.$"

SootopolisCity_Gym_B1F_Text_CrissyPostBattle:
	.string "He used to have a normal floor.\pSaid it made reaching him too\npredictable.$"

SootopolisCity_Gym_B1F_Text_DaphneIntro:
	.string "I joined because of the elegant water\ndisplays.\pI have been catching falling people\never since.$"

SootopolisCity_Gym_B1F_Text_DaphneDefeat:
	.string "You landed better than most.$"

SootopolisCity_Gym_B1F_Text_DaphnePostBattle:
	.string "If someone asks about the ceiling, say\nit is interactive.$"

SootopolisCity_Gym_B1F_Text_ConnieIntro:
	.string "You are dripping on my POKéMON.\pIt is a WATER type, but there are limits.$"

SootopolisCity_Gym_B1F_Text_ConnieDefeat:
	.string "It has become slightly more water.$"

SootopolisCity_Gym_B1F_Text_ConniePostBattle:
	.string "Walk on each ice tile once.\pNot twice. Twice brings you back to my\ndamp workplace.$"

SootopolisCity_Gym_B1F_Text_BridgetIntro:
	.string "This is the highest-level GYM in HOENN.\pI work on the lowest floor.$"

SootopolisCity_Gym_B1F_Text_BridgetDefeat:
	.string "I may be promoted sideways.$"

SootopolisCity_Gym_B1F_Text_BridgetPostBattle:
	.string "One day I will train somewhere with a\nroof that stays attached.$"

SootopolisCity_Gym_B1F_Text_OliviaIntro:
	.string "JUAN taught me personally.\pMostly how to stand while something\nleaks.$"

SootopolisCity_Gym_B1F_Text_OliviaDefeat:
	.string "I moved. That was the problem.$"

SootopolisCity_Gym_B1F_Text_OliviaPostBattle:
	.string "You could work here.\pWe have openings. Most are directly\nabove us.$"

SootopolisCity_Gym_B1F_Text_TiffanyIntro:
	.string "A graceful journey across the ice.\pYours ended with your feet beside your\nears.$"

SootopolisCity_Gym_B1F_Text_TiffanyDefeat:
	.string "That was more graceful.$"

SootopolisCity_Gym_B1F_Text_TiffanyPostBattle:
	.string "Anyone can learn balance.\pThe floor has to cooperate.$"

SootopolisCity_Gym_B1F_Text_BethanyIntro:
	.string "Time flies when I am with my POKéMON.\pIt is Thursday in this corner.$"

SootopolisCity_Gym_B1F_Text_BethanyDefeat:
	.string "Friday.$"

SootopolisCity_Gym_B1F_Text_BethanyPostBattle:
	.string "I would like to go home before the\nweekend melts.$"

SootopolisCity_Gym_B1F_Text_AnnikaIntro:
	.string "My POKéMON is very rare.\pIt has only met itself once.$"

SootopolisCity_Gym_B1F_Text_AnnikaDefeat:
	.string "It did not enjoy meeting you either.$"

SootopolisCity_Gym_B1F_Text_AnnikaPostBattle:
	.string "JUAN said it was beautiful.\pHe says that about buckets too, but I\nkept the compliment.$"

SootopolisCity_Gym_B1F_Text_BriannaIntro:
	.string "You look serious.\pDid you leave the rest of your\nexpression upstairs?$"

SootopolisCity_Gym_B1F_Text_BriannaDefeat:
	.string "There it is.$"

SootopolisCity_Gym_B1F_Text_BriannaPostBattle:
	.string "JUAN is waiting.\pHis coat takes up most of the waiting\narea.$"

