OldaleTown_House1_MapScripts::
	.byte 0

OldaleTown_House1_EventScript_Woman::
	msgbox OldaleTown_House1_Text_LeftPokemonGoesOutFirst, MSGBOX_NPC
	end

OldaleTown_House1_Text_LeftPokemonGoesOutFirst:
	.string "Welcome. These are display dads.\pThe first POKéMON in your party goes\ninto battle first. You can change the\porder.\pSame principle with fathers. Put the\nuseful one at the front.$"


OldaleTown_House1_EventScript_LoanDad::
	lock
	faceplayer
	msgbox OldaleTown_House1_Text_BorrowDad, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, NO, OldaleTown_House1_EventScript_NoDad
	msgbox OldaleTown_House1_Text_DadLeaving, MSGBOX_DEFAULT
	closemessage
	applymovement LOCALID_OLDALE_LOAN_DAD, OldaleTown_House1_Movement_DadLeaving
	waitmovement 0
	playse SE_EXIT
	removeobject LOCALID_OLDALE_LOAN_DAD
	msgbox OldaleTown_House1_Text_DadGone, MSGBOX_DEFAULT
	release
	end

OldaleTown_House1_EventScript_NoDad:
	msgbox OldaleTown_House1_Text_NoDad, MSGBOX_DEFAULT
	release
	end

OldaleTown_House1_Movement_DadLeaving:
	jump_in_place_up
	step_end

OldaleTown_House1_EventScript_DadTwo::
	msgbox OldaleTown_House1_Text_DadTwo, MSGBOX_NPC
	end

OldaleTown_House1_EventScript_DadThree::
	msgbox OldaleTown_House1_Text_DadThree, MSGBOX_NPC
	end

OldaleTown_House1_Text_BorrowDad:
	.string "Borrow a dad?\pNo deposit. He brings his own\ndisappointment.$"

OldaleTown_House1_Text_DadLeaving:
	.string "DAD: Right.\pJust popping out for milk.$"

OldaleTown_House1_Text_DadGone:
	.string "You now have a dad somewhere.$"

OldaleTown_House1_Text_NoDad:
	.string "DAD: I'll be here if you change your\nheating.$"

OldaleTown_House1_Text_DadTwo:
	.string "DAD: It takes twelve fathers to make a\ngrandfather.\pWe're short.$"

OldaleTown_House1_Text_DadThree:
	.string "DAD: Don't touch the display son.\pHe's drying.$"
