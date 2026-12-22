EventScript_NurseHeal::
	respawn_here
	getpartysize
	goto_if_eq VAR_RESULT, 0, EventScript_NurseHeal_NoPokemon
	callnative IsTalkingToNurse
	goto_if_eq VAR_RESULT, FALSE, Common_EventScript_OutOfCenterPartyHeal
	copyvar VAR_0x800B, VAR_LAST_TALKED
	call Common_EventScript_PkmnCenterNurse
	waitmessage
	waitbuttonpress
	return

EventScript_NurseHeal_NoPokemon::
	msgbox EventScript_NurseHeal_Text_NoPokemon, MSGBOX_DEFAULT
	return

EventScript_NurseHeal_Text_NoPokemon:
	.string "Hello, and welcome to\n"
	.string "the POKéMON CENTER.\p"
	.string "Please come back when you have\n"
	.string "a POKéMON to rest.$"

Common_EventScript_PkmnCenterNurse::
	lock
	faceplayer
	call_if_set FLAG_BOUGHT_HEALTH_INSURANCE, EventScript_NurseRejectInsurance
	setvar VAR_0x8004, 0
	specialvar VAR_RESULT, CountPlayerTrainerStars
	goto_if_eq VAR_RESULT, 4, EventScript_PkmnCenterNurse_GoldCard
	msgbox gText_WouldYouLikeToRestYourPkmn, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, YES, EventScript_PkmnCenterNurse_HealPkmn
	goto_if_eq VAR_RESULT, NO, EventScript_PkmnCenterNurse_Goodbye
	end

EventScript_PkmnCenterNurse_Goodbye::
	message gText_WeHopeToSeeYouAgain
	return

@ VAR_0x8004 is 1 when player has Gold Card; jumps are identical
EventScript_PkmnCenterNurse_HealPkmn::
	special BufferPokemonCenterBill
	msgbox gText_PokemonCenterBill, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, NO, EventScript_PkmnCenterNurse_DeclinedBill
	specialvar VAR_RESULT, TryPayPokemonCenterBill
	goto_if_eq VAR_RESULT, FALSE, EventScript_PkmnCenterNurse_CannotPay
	incrementgamestat GAME_STAT_USED_POKECENTER
	call_if_eq VAR_0x8004, 0, EventScript_PkmnCenterNurse_IllTakeYourPkmn
	call_if_eq VAR_0x8004, 1, EventScript_PkmnCenterNurse_IllTakeYourPkmn2
	waitmessage
	call EventScript_PkmnCenterNurse_TakeAndHealPkmn
	special TreatPartyInfections
	goto_if_unset FLAG_POKERUS_EXPLAINED, EventScript_PkmnCenterNurse_CheckPokerus
	goto EventScript_PkmnCenterNurse_CheckTrainerHillAndUnionRoom
	end

EventScript_PkmnCenterNurse_IllTakeYourPkmn::
	message gText_IllTakeYourPkmn
	return

EventScript_PkmnCenterNurse_IllTakeYourPkmn2::
	message gText_IllTakeYourPkmn2
	return

EventScript_PkmnCenterNurse_TakeAndHealPkmn::
	applywaitmovement VAR_0x800B, Common_Movement_WalkInPlaceFasterLeft
	dofieldeffect FLDEFF_POKECENTER_HEAL
	waitfieldeffect FLDEFF_POKECENTER_HEAL
	applywaitmovement VAR_0x800B, Common_Movement_WalkInPlaceFasterDown
	special HealPlayerParty
	return

EventScript_PkmnCenterNurse_CheckTrainerHillAndUnionRoom::
	specialvar VAR_RESULT, PlayerNotAtTrainerHillEntrance
	goto_if_eq VAR_RESULT, 0, EventScript_PkmnCenterNurse_ReturnPkmn
	specialvar VAR_RESULT, BufferUnionRoomPlayerName
	copyvar VAR_0x8008, VAR_RESULT
	goto_if_eq VAR_0x8008, 0, EventScript_PkmnCenterNurse_ReturnPkmn
	goto_if_eq VAR_0x8008, 1, EventScript_PkmnCenterNurse_PlayerWaitingInUnionRoom
	end

@ VAR_0x8004 is 1 when player has Gold Card
EventScript_PkmnCenterNurse_ReturnPkmn::
	goto_if_eq VAR_0x8004, 1, EventScript_PkmnCenterNurse_ReturnPkmn2
	message gText_RestoredPkmnToFullHealth
	waitmessage
	applywaitmovement VAR_0x800B, Movement_PkmnCenterNurse_Bow
	message gText_WeHopeToSeeYouAgain
	return

EventScript_PkmnCenterNurse_ReturnPkmn2::
	message gText_ThankYouForWaiting
	waitmessage
	applywaitmovement VAR_0x800B, Movement_PkmnCenterNurse_Bow
	message gText_WeHopeToSeeYouAgain2
	return

EventScript_PkmnCenterNurse_PlayerWaitingInUnionRoom::
	goto_if_set FLAG_NURSE_UNION_ROOM_REMINDER, EventScript_PkmnCenterNurse_ReturnPkmn
	msgbox gText_RestoredPkmnToFullHealth, MSGBOX_DEFAULT
	setflag FLAG_NURSE_UNION_ROOM_REMINDER
	message CableClub_Text_PlayerIsWaiting
	waitmessage
	applywaitmovement VAR_0x800B, Movement_PkmnCenterNurse_Bow
	message gText_WeHopeToSeeYouAgain
	return

EventScript_PkmnCenterNurse_CheckPokerus::
	specialvar VAR_RESULT, IsPokerusInParty
	goto_if_eq VAR_RESULT, TRUE, EventScript_PkmnCenterNurse_ExplainPokerus
	goto_if_eq VAR_RESULT, FALSE, EventScript_PkmnCenterNurse_CheckTrainerHillAndUnionRoom
	end

EventScript_PkmnCenterNurse_ExplainPokerus::
	message gText_PokerusExplanation
	setflag FLAG_POKERUS_EXPLAINED
	return

EventScript_PkmnCenterNurse_GoldCard::
	goto_if_set FLAG_NURSE_MENTIONS_GOLD_CARD, EventScript_PkmnCenterNurse_AskForUsual
	setflag FLAG_NURSE_MENTIONS_GOLD_CARD
	msgbox gText_WelcomeCutShort, MSGBOX_DEFAULT
	playse SE_PIN
	applywaitmovement VAR_0x800B, Common_Movement_ExclamationMark
	applywaitmovement VAR_0x800B, Common_Movement_Delay48
	msgbox gText_NoticesGoldCard, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, YES, EventScript_PkmnCenterNurse_GoldCardHealPkmn
	message gText_WeHopeToSeeYouAgain2
	return

EventScript_PkmnCenterNurse_AskForUsual::
	msgbox gText_YouWantTheUsual, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, YES, EventScript_PkmnCenterNurse_GoldCardHealPkmn
	message gText_WeHopeToSeeYouAgain2
	return

EventScript_PkmnCenterNurse_GoldCardHealPkmn::
	setvar VAR_0x8004, 1
	goto EventScript_PkmnCenterNurse_HealPkmn
	end

Movement_PkmnCenterNurse_Bow:
	nurse_joy_bow
	delay_4
	step_end

EventScript_PkmnCenterNurse_DeclinedBill::
	message gText_PokemonCenterDeclinedBill
	return

EventScript_PkmnCenterNurse_CannotPay::
	message gText_PokemonCenterCannotPay
	return

EventScript_NurseRejectInsurance::
	msgbox Text_NurseRejectInsurance, MSGBOX_DEFAULT
	return

Text_NurseRejectInsurance:
	.string "Sorry, we don't accept that\nhealth insurance.$"
