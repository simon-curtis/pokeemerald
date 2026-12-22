@ Once-only household theft. Uses existing furniture and persistent flags.

HouseLoot_EventScript_BRENDAN_CUPBOARD::
	lockall
	goto_if_set FLAG_LOOTED_BRENDAN_CUPBOARD, HouseLoot_EventScript_BRENDAN_CUPBOARD_Empty
	msgbox HouseLoot_Text_BRENDAN_CUPBOARD, MSGBOX_DEFAULT
	msgbox HouseLoot_Text_TakeMoney, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, NO, HouseLoot_EventScript_Done
	setvar VAR_0x8005, 0
	specialvar VAR_RESULT, TryStealHouseMoney
	goto_if_eq VAR_RESULT, 2, HouseLoot_EventScript_WalletFull
	goto_if_eq VAR_RESULT, 0, HouseLoot_EventScript_BRENDAN_CUPBOARD_Empty
	playfanfare MUS_OBTAIN_ITEM
	msgbox HouseLoot_Text_Taken, MSGBOX_DEFAULT
	waitfanfare
	goto HouseLoot_EventScript_Done

HouseLoot_EventScript_BRENDAN_CUPBOARD_Empty:
	msgbox HouseLoot_Text_BRENDAN_CUPBOARD_Empty, MSGBOX_DEFAULT
	goto HouseLoot_EventScript_Done

HouseLoot_Text_BRENDAN_CUPBOARD:
	.string "An envelope behind the plates.\pFUNERAL: ¥250.\pThe name is in pencil.$"
HouseLoot_Text_BRENDAN_CUPBOARD_Empty:
	.string "The envelope is empty.\pThe name is still in pencil.$"

HouseLoot_EventScript_BRENDAN_FRIDGE::
	lockall
	goto_if_set FLAG_LOOTED_BRENDAN_FRIDGE, HouseLoot_EventScript_BRENDAN_FRIDGE_Empty
	msgbox HouseLoot_Text_BRENDAN_FRIDGE, MSGBOX_DEFAULT
	msgbox HouseLoot_Text_TakeMoney, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, NO, HouseLoot_EventScript_Done
	setvar VAR_0x8005, 1
	specialvar VAR_RESULT, TryStealHouseMoney
	goto_if_eq VAR_RESULT, 2, HouseLoot_EventScript_WalletFull
	goto_if_eq VAR_RESULT, 0, HouseLoot_EventScript_BRENDAN_FRIDGE_Empty
	playfanfare MUS_OBTAIN_ITEM
	msgbox HouseLoot_Text_Taken, MSGBOX_DEFAULT
	waitfanfare
	goto HouseLoot_EventScript_Done

HouseLoot_EventScript_BRENDAN_FRIDGE_Empty:
	msgbox HouseLoot_Text_BRENDAN_FRIDGE_Empty, MSGBOX_DEFAULT
	goto HouseLoot_EventScript_Done

HouseLoot_Text_BRENDAN_FRIDGE:
	.string "¥100 under a cold sausage.\pThe sausage has a hospital bracelet.$"
HouseLoot_Text_BRENDAN_FRIDGE_Empty:
	.string "The sausage is still here.$"

HouseLoot_EventScript_MAY_CUPBOARD::
	lockall
	goto_if_set FLAG_LOOTED_MAY_CUPBOARD, HouseLoot_EventScript_MAY_CUPBOARD_Empty
	msgbox HouseLoot_Text_MAY_CUPBOARD, MSGBOX_DEFAULT
	msgbox HouseLoot_Text_TakeMoney, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, NO, HouseLoot_EventScript_Done
	setvar VAR_0x8005, 2
	specialvar VAR_RESULT, TryStealHouseMoney
	goto_if_eq VAR_RESULT, 2, HouseLoot_EventScript_WalletFull
	goto_if_eq VAR_RESULT, 0, HouseLoot_EventScript_MAY_CUPBOARD_Empty
	playfanfare MUS_OBTAIN_ITEM
	msgbox HouseLoot_Text_Taken, MSGBOX_DEFAULT
	waitfanfare
	goto HouseLoot_EventScript_Done

HouseLoot_EventScript_MAY_CUPBOARD_Empty:
	msgbox HouseLoot_Text_MAY_CUPBOARD_Empty, MSGBOX_DEFAULT
	goto HouseLoot_EventScript_Done

HouseLoot_Text_MAY_CUPBOARD:
	.string "An envelope marked EMERGENCY.\p¥350.\pSomeone has crossed out the word\ntwice.$"
HouseLoot_Text_MAY_CUPBOARD_Empty:
	.string "The emergency has no money.$"

HouseLoot_EventScript_MAY_FRIDGE::
	lockall
	goto_if_set FLAG_LOOTED_MAY_FRIDGE, HouseLoot_EventScript_MAY_FRIDGE_Empty
	msgbox HouseLoot_Text_MAY_FRIDGE, MSGBOX_DEFAULT
	msgbox HouseLoot_Text_TakeMoney, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, NO, HouseLoot_EventScript_Done
	setvar VAR_0x8005, 3
	specialvar VAR_RESULT, TryStealHouseMoney
	goto_if_eq VAR_RESULT, 2, HouseLoot_EventScript_WalletFull
	goto_if_eq VAR_RESULT, 0, HouseLoot_EventScript_MAY_FRIDGE_Empty
	playfanfare MUS_OBTAIN_ITEM
	msgbox HouseLoot_Text_Taken, MSGBOX_DEFAULT
	waitfanfare
	goto HouseLoot_EventScript_Done

HouseLoot_EventScript_MAY_FRIDGE_Empty:
	msgbox HouseLoot_Text_MAY_FRIDGE_Empty, MSGBOX_DEFAULT
	goto HouseLoot_EventScript_Done

HouseLoot_Text_MAY_FRIDGE:
	.string "¥150 in a butter dish.\pThere is a photograph of the butter\nunderneath.$"
HouseLoot_Text_MAY_FRIDGE_Empty:
	.string "Just the photograph now.$"

HouseLoot_EventScript_BRENDAN_MATTRESS::
	lockall
	goto_if_set FLAG_LOOTED_BRENDAN_MATTRESS, HouseLoot_EventScript_BRENDAN_MATTRESS_Empty
	msgbox HouseLoot_Text_BRENDAN_MATTRESS, MSGBOX_DEFAULT
	msgbox HouseLoot_Text_TakeMoney, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, NO, HouseLoot_EventScript_Done
	setvar VAR_0x8005, 4
	specialvar VAR_RESULT, TryStealHouseMoney
	goto_if_eq VAR_RESULT, 2, HouseLoot_EventScript_WalletFull
	goto_if_eq VAR_RESULT, 0, HouseLoot_EventScript_BRENDAN_MATTRESS_Empty
	playfanfare MUS_OBTAIN_ITEM
	msgbox HouseLoot_Text_Taken, MSGBOX_DEFAULT
	waitfanfare
	goto HouseLoot_EventScript_Done

HouseLoot_EventScript_BRENDAN_MATTRESS_Empty:
	msgbox HouseLoot_Text_BRENDAN_MATTRESS_Empty, MSGBOX_DEFAULT
	goto HouseLoot_EventScript_Done

HouseLoot_Text_BRENDAN_MATTRESS:
	.string "¥200 under the mattress.\pThe mattress is warm on both sides.$"
HouseLoot_Text_BRENDAN_MATTRESS_Empty:
	.string "There are fingernail marks on the\nunderside.$"

HouseLoot_EventScript_MAY_MATTRESS::
	lockall
	goto_if_set FLAG_LOOTED_MAY_MATTRESS, HouseLoot_EventScript_MAY_MATTRESS_Empty
	msgbox HouseLoot_Text_MAY_MATTRESS, MSGBOX_DEFAULT
	msgbox HouseLoot_Text_TakeMoney, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, NO, HouseLoot_EventScript_Done
	setvar VAR_0x8005, 5
	specialvar VAR_RESULT, TryStealHouseMoney
	goto_if_eq VAR_RESULT, 2, HouseLoot_EventScript_WalletFull
	goto_if_eq VAR_RESULT, 0, HouseLoot_EventScript_MAY_MATTRESS_Empty
	playfanfare MUS_OBTAIN_ITEM
	msgbox HouseLoot_Text_Taken, MSGBOX_DEFAULT
	waitfanfare
	goto HouseLoot_EventScript_Done

HouseLoot_EventScript_MAY_MATTRESS_Empty:
	msgbox HouseLoot_Text_MAY_MATTRESS_Empty, MSGBOX_DEFAULT
	goto HouseLoot_EventScript_Done

HouseLoot_Text_MAY_MATTRESS:
	.string "¥300 under the mattress.\pA note says: IN CASE DAD COMES BACK.$"
HouseLoot_Text_MAY_MATTRESS_Empty:
	.string "The note has been turned over.\pIt says: DO NOT GIVE HIM THIS.$"

HouseLoot_EventScript_OLDALE_DISPLAY::
	lockall
	goto_if_set FLAG_LOOTED_OLDALE_DISPLAY, HouseLoot_EventScript_OLDALE_DISPLAY_Empty
	msgbox HouseLoot_Text_OLDALE_DISPLAY, MSGBOX_DEFAULT
	msgbox HouseLoot_Text_TakeMoney, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, NO, HouseLoot_EventScript_Done
	setvar VAR_0x8005, 6
	specialvar VAR_RESULT, TryStealHouseMoney
	goto_if_eq VAR_RESULT, 2, HouseLoot_EventScript_WalletFull
	goto_if_eq VAR_RESULT, 0, HouseLoot_EventScript_OLDALE_DISPLAY_Empty
	playfanfare MUS_OBTAIN_ITEM
	msgbox HouseLoot_Text_Taken, MSGBOX_DEFAULT
	waitfanfare
	goto HouseLoot_EventScript_Done

HouseLoot_EventScript_OLDALE_DISPLAY_Empty:
	msgbox HouseLoot_Text_OLDALE_DISPLAY_Empty, MSGBOX_DEFAULT
	goto HouseLoot_EventScript_Done

HouseLoot_Text_OLDALE_DISPLAY:
	.string "A drawer marked DAD RETURNS.\pThere are no dads in it.\pThere is ¥450.$"
HouseLoot_Text_OLDALE_DISPLAY_Empty:
	.string "A receipt for one father.\pReason for return: damp.$"

HouseLoot_EventScript_OLDALE_MEDICINE::
	lockall
	goto_if_set FLAG_LOOTED_OLDALE_MEDICINE, HouseLoot_EventScript_OLDALE_MEDICINE_Empty
	msgbox HouseLoot_Text_OLDALE_MEDICINE, MSGBOX_DEFAULT
	msgbox HouseLoot_Text_TakeMoney, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, NO, HouseLoot_EventScript_Done
	setvar VAR_0x8005, 7
	specialvar VAR_RESULT, TryStealHouseMoney
	goto_if_eq VAR_RESULT, 2, HouseLoot_EventScript_WalletFull
	goto_if_eq VAR_RESULT, 0, HouseLoot_EventScript_OLDALE_MEDICINE_Empty
	playfanfare MUS_OBTAIN_ITEM
	msgbox HouseLoot_Text_Taken, MSGBOX_DEFAULT
	waitfanfare
	goto HouseLoot_EventScript_Done

HouseLoot_EventScript_OLDALE_MEDICINE_Empty:
	msgbox HouseLoot_Text_OLDALE_MEDICINE_Empty, MSGBOX_DEFAULT
	goto HouseLoot_EventScript_Done

HouseLoot_Text_OLDALE_MEDICINE:
	.string "An envelope marked HEART MEDICINE.\p¥550.\pThe next dose is tomorrow.$"
HouseLoot_Text_OLDALE_MEDICINE_Empty:
	.string "An empty envelope.\pThe next dose is still tomorrow.$"

HouseLoot_EventScript_PETALBURG_HOLIDAY::
	lockall
	goto_if_set FLAG_LOOTED_PETALBURG_HOLIDAY, HouseLoot_EventScript_PETALBURG_HOLIDAY_Empty
	msgbox HouseLoot_Text_PETALBURG_HOLIDAY, MSGBOX_DEFAULT
	msgbox HouseLoot_Text_TakeMoney, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, NO, HouseLoot_EventScript_Done
	setvar VAR_0x8005, 8
	specialvar VAR_RESULT, TryStealHouseMoney
	goto_if_eq VAR_RESULT, 2, HouseLoot_EventScript_WalletFull
	goto_if_eq VAR_RESULT, 0, HouseLoot_EventScript_PETALBURG_HOLIDAY_Empty
	playfanfare MUS_OBTAIN_ITEM
	msgbox HouseLoot_Text_Taken, MSGBOX_DEFAULT
	waitfanfare
	goto HouseLoot_EventScript_Done

HouseLoot_EventScript_PETALBURG_HOLIDAY_Empty:
	msgbox HouseLoot_Text_PETALBURG_HOLIDAY_Empty, MSGBOX_DEFAULT
	goto HouseLoot_EventScript_Done

HouseLoot_Text_PETALBURG_HOLIDAY:
	.string "A jar marked HOLIDAY.\p¥400 and a photograph of a hospital car\npark.$"
HouseLoot_Text_PETALBURG_HOLIDAY_Empty:
	.string "The photograph is stuck to the bottom.$"

HouseLoot_EventScript_PETALBURG_BEDSIDE::
	lockall
	goto_if_set FLAG_LOOTED_PETALBURG_BEDSIDE, HouseLoot_EventScript_PETALBURG_BEDSIDE_Empty
	msgbox HouseLoot_Text_PETALBURG_BEDSIDE, MSGBOX_DEFAULT
	msgbox HouseLoot_Text_TakeMoney, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, NO, HouseLoot_EventScript_Done
	setvar VAR_0x8005, 9
	specialvar VAR_RESULT, TryStealHouseMoney
	goto_if_eq VAR_RESULT, 2, HouseLoot_EventScript_WalletFull
	goto_if_eq VAR_RESULT, 0, HouseLoot_EventScript_PETALBURG_BEDSIDE_Empty
	playfanfare MUS_OBTAIN_ITEM
	msgbox HouseLoot_Text_Taken, MSGBOX_DEFAULT
	waitfanfare
	goto HouseLoot_EventScript_Done

HouseLoot_EventScript_PETALBURG_BEDSIDE_Empty:
	msgbox HouseLoot_Text_PETALBURG_BEDSIDE_Empty, MSGBOX_DEFAULT
	goto HouseLoot_EventScript_Done

HouseLoot_Text_PETALBURG_BEDSIDE:
	.string "¥250 in the bedside drawer.\pThere is a spare set of teeth.\pThey are all canines.$"
HouseLoot_Text_PETALBURG_BEDSIDE_Empty:
	.string "The teeth have changed position.$"

HouseLoot_EventScript_WalletFull:
	msgbox HouseLoot_Text_WalletFull, MSGBOX_DEFAULT
HouseLoot_EventScript_Done:
	releaseall
	end

HouseLoot_Text_TakeMoney:
	.string "Steal the money?$"

HouseLoot_Text_Taken:
	.string "You took ¥{STR_VAR_1}.$"

HouseLoot_Text_WalletFull:
	.string "Your wallet is full.\nThe money stays here.$"
