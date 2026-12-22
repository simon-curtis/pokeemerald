@ RETURNS: authored scenes. Persistent state belongs exclusively to this package.
Returns_Initialize::
	setvar VAR_UNUSED_0x40FA, 0
	setflag FLAG_SYS_CLOCK_SET
	setflag FLAG_SYS_B_DASH
	end

Returns_Hushwell_MapScripts::
	map_script MAP_SCRIPT_ON_FRAME_TABLE, Returns_ArrivalTable
	.byte 0
Returns_ArrivalTable:
	map_script_2 VAR_UNUSED_0x40FA, 0, Returns_Arrival
	.2byte 0
Returns_Arrival:
	lockall
	setvar VAR_UNUSED_0x40FA, 1
	msgbox Returns_Text_Arrival, MSGBOX_DEFAULT
	releaseall
	end
Returns_Depot_MapScripts::
	.byte 0
Returns_Store_MapScripts::
	.byte 0
Returns_ExitRoad_MapScripts::
	.byte 0

Returns_Ada::
	lock
	faceplayer
	goto_if_ge VAR_UNUSED_0x40FA, 4, Returns_AdaDone
	goto_if_eq VAR_UNUSED_0x40FA, 3, Returns_Deliver
	msgbox Returns_Text_Task, MSGBOX_DEFAULT
	release
	end
Returns_Deliver:
	msgbox Returns_Text_Delivered, MSGBOX_DEFAULT
	setvar VAR_UNUSED_0x40FA, 4
	setflag FLAG_UNUSED_0x1DE
	removeobject 2
	release
	end
Returns_AdaDone:
	msgbox Returns_Text_Open, MSGBOX_DEFAULT
	release
	end
Returns_Gate::
	msgbox Returns_Text_Gate, MSGBOX_NPC
	end
Returns_Resident::
	msgbox Returns_Text_Resident, MSGBOX_NPC
	end
Returns_Water::
	msgbox Returns_Text_Water, MSGBOX_NPC
	end
Returns_Queue::
	msgbox Returns_Text_Queue, MSGBOX_NPC
	end
Returns_Keeper::
	lock
	faceplayer
	goto_if_ge VAR_UNUSED_0x40FA, 2, Returns_KeeperAfter
	msgbox Returns_Text_Keeper, MSGBOX_DEFAULT
	release
	end
Returns_KeeperAfter:
	msgbox Returns_Text_KeeperAfter, MSGBOX_DEFAULT
	release
	end
Returns_ChooseOddish::
	setvar VAR_0x8004, SPECIES_ODDISH
	goto Returns_Choose
Returns_ChooseMarill::
	setvar VAR_0x8004, SPECIES_MARILL
	goto Returns_Choose
Returns_ChoosePoochyena::
	setvar VAR_0x8004, SPECIES_POOCHYENA
	goto Returns_Choose
Returns_Choose:
	lock
	goto_if_ge VAR_UNUSED_0x40FA, 2, Returns_AlreadyChosen
	bufferspeciesname STR_VAR_1, VAR_0x8004
	msgbox Returns_Text_Choose, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, NO, Returns_Decline
	givemon VAR_0x8004, 7, ITEM_NONE
	setvar VAR_UNUSED_0x40FA, 2
	setflag FLAG_SYS_POKEMON_GET
	giveitem ITEM_POKE_BALL, 5
	msgbox Returns_Text_Partner, MSGBOX_DEFAULT
	release
	end
Returns_Decline:
	release
	end
Returns_AlreadyChosen:
	msgbox Returns_Text_AlreadyChosen, MSGBOX_DEFAULT
	release
	end
Returns_Storekeeper::
	msgbox Returns_Text_Storekeeper, MSGBOX_NPC
	end
Returns_Parcel::
	lock
	goto_if_ge VAR_UNUSED_0x40FA, 3, Returns_Empty
	goto_if_lt VAR_UNUSED_0x40FA, 2, Returns_Unprepared
	msgbox Returns_Text_Rustling, MSGBOX_DEFAULT
	closemessage
	setwildbattle SPECIES_ZIGZAGOON, 3, ITEM_NONE
	dowildbattle
	specialvar VAR_RESULT, GetBattleOutcome
	goto_if_eq VAR_RESULT, B_OUTCOME_WON, Returns_Collect
	goto_if_eq VAR_RESULT, B_OUTCOME_CAUGHT, Returns_Collect
	release
	end
Returns_Collect:
	setvar VAR_UNUSED_0x40FA, 3
	msgbox Returns_Text_Collected, MSGBOX_DEFAULT
	release
	end
Returns_Unprepared:
	msgbox Returns_Text_Unprepared, MSGBOX_DEFAULT
	release
	end
Returns_Empty:
	msgbox Returns_Text_Empty, MSGBOX_DEFAULT
	release
	end
Returns_BackToTown::
	lockall
	warp MAP_RETURNS_HUSHWELL, 2
	waitstate
	releaseall
	end
Returns_RoadEnd::
	lock
	faceplayer
	goto_if_ge VAR_UNUSED_0x40FA, 5, Returns_RoadDirections
	msgbox Returns_Text_RoadEnd, MSGBOX_DEFAULT
	setvar VAR_UNUSED_0x40FA, 5
	release
	end

Returns_Text_Arrival:
	.string "ADA: You're late.\pNobody can leave, so that's quite\nan achievement.\pThe exit's in a parcel.\nWrong address.\pGo into LOST PROPERTY, northwest.\nChoose a POKéMON for your shift.\pThen fetch the parcel from the\nSTORE, southeast of the pond.$"
Returns_Text_Task:
	.string "ADA: LOST PROPERTY is northwest.\nThe STORE is southeast.\pBring me the parcel marked EXIT.\nDon't stand inside it.$"
Returns_Text_Delivered:
	.string "ADA: There it is.\pShe turns the parcel upside down.\nA draught comes out.\pADA: Right. The house northeast\nof the pond goes somewhere now.\pTake a look. If it's Tuesday out\nthere, come straight back.$"
Returns_Text_Open:
	.string "ADA: Through the northeast house.\pLeave the door. It's council.$"
Returns_Text_Gate:
	.string "This house has no outside yet.\pI'm holding the place where\nit's going to be.$"
Returns_Text_Resident:
	.string "My wife went upstairs in March.\pWe live in a bungalow.$"
Returns_Text_Water:
	.string "Fresh water.\pChanged it this morning.$"
Returns_Text_Queue:
	.string "I'm first.\pFor whatever this is.$"
Returns_Text_Keeper:
	.string "Take one of those three.\pODDISH, MARILL, POOCHYENA.\nThey know the job.\pDon't let them sign anything.$"
Returns_Text_KeeperAfter:
	.string "The STORE is across the pond,\nto the southeast.\pIf the parcel moves, hit it.\nThat's in the handbook.$"
Returns_Text_Choose:
	.string "{STR_VAR_1}.\nClock this one in?$"
Returns_Text_Partner:
	.string "Your colleague is ready.\pThe parcel is in the STORE,\nsoutheast of the pond.$"
Returns_Text_AlreadyChosen:
	.string "One employee per employee.$"
Returns_Text_Storekeeper:
	.string "The little ball at the back.\pIt's been breathing.\nI haven't.$"
Returns_Text_Unprepared:
	.string "Something scratches inside.\pBetter collect a POKéMON from\nLOST PROPERTY first.$"
Returns_Text_Rustling:
	.string "The label says EXIT.\pSomething inside is eating\nthe instructions.$"
Returns_Text_Collected:
	.string "You pick up the exit.\nIt's mostly peel.\pTake it to ADA by the pond.$"
Returns_Text_Empty:
	.string "Just the bit it came in.$"
Returns_Text_RoadEnd:
	.string "Oh. HUSHWELL's back.\pWe had a cupboard here yesterday.\nEight people in it.\pABSENTIA's still missing.\pThe address office is northeast.\nYellow roof. It's stayed put.$"

Returns_DepotSign::
	msgbox Returns_Text_DepotSign, MSGBOX_SIGN
	end
Returns_StoreSign::
	msgbox Returns_Text_StoreSign, MSGBOX_SIGN
	end
Returns_ExitSign::
	msgbox Returns_Text_ExitSign, MSGBOX_SIGN
	end
Returns_Text_DepotSign:
	.string "LOST PROPERTY\nStaff wanted. Staff also lost.$"
Returns_Text_StoreSign:
	.string "STORE\nAll parcels are the correct size.$"
Returns_Text_ExitSign:
	.string "OUTSIDE\nPlease use the door.$"

@ Chapter 2: the address is portable; the city is not currently present.
Returns_Registry_MapScripts::
	.byte 0
Returns_Absentia_MapScripts::
	.byte 0
Returns_RoadDirections:
	msgbox Returns_Text_RoadDirections, MSGBOX_DEFAULT
	release
	end
Returns_Registrar::
	lock
	faceplayer
	goto_if_ge VAR_UNUSED_0x40FA, 8, Returns_VisitCity
	goto_if_eq VAR_UNUSED_0x40FA, 7, Returns_RegisterAddress
	goto_if_eq VAR_UNUSED_0x40FA, 6, Returns_AddressReminder
	msgbox Returns_Text_Registrar, MSGBOX_DEFAULT
	setvar VAR_UNUSED_0x40FA, 6
	release
	end
Returns_AddressReminder:
	msgbox Returns_Text_AddressReminder, MSGBOX_DEFAULT
	release
	end
Returns_RegisterAddress:
	msgbox Returns_Text_RegisterAddress, MSGBOX_DEFAULT
	setvar VAR_UNUSED_0x40FA, 8
	giveitem ITEM_POKE_BALL, 5
	goto Returns_VisitCity
Returns_VisitCity:
	msgbox Returns_Text_VisitCity, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, NO, Returns_Decline
	closemessage
	warp MAP_RETURNS_ABSENTIA, 0
	waitstate
	release
	end
Returns_Address::
	lock
	goto_if_ge VAR_UNUSED_0x40FA, 7, Returns_AddressGone
	goto_if_lt VAR_UNUSED_0x40FA, 6, Returns_AddressUnclaimed
	msgbox Returns_Text_Address, MSGBOX_DEFAULT
	closemessage
	setwildbattle SPECIES_WHISMUR, 4, ITEM_NONE
	dowildbattle
	specialvar VAR_RESULT, GetBattleOutcome
	goto_if_eq VAR_RESULT, B_OUTCOME_WON, Returns_AddressCollected
	goto_if_eq VAR_RESULT, B_OUTCOME_CAUGHT, Returns_AddressCollected
	release
	end
Returns_AddressCollected:
	setvar VAR_UNUSED_0x40FA, 7
	msgbox Returns_Text_AddressCollected, MSGBOX_DEFAULT
	release
	end
Returns_AddressUnclaimed:
	msgbox Returns_Text_AddressUnclaimed, MSGBOX_DEFAULT
	release
	end
Returns_AddressGone:
	msgbox Returns_Text_AddressGone, MSGBOX_DEFAULT
	release
	end
Returns_Rest::
	lock
	faceplayer
	msgbox Returns_Text_Rest, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, NO, Returns_Decline
	special HealPlayerParty
	msgbox Returns_Text_Rested, MSGBOX_DEFAULT
	release
	end
Returns_Waiting::
	msgbox Returns_Text_Waiting, MSGBOX_NPC
	end
Returns_LeaveCity::
	lockall
	warp MAP_RETURNS_EXITROAD, 0
	waitstate
	releaseall
	end
Returns_CityResident::
	msgbox Returns_Text_CityResident, MSGBOX_NPC
	end
Returns_Bath::
	msgbox Returns_Text_Bath, MSGBOX_NPC
	end
Returns_Text_RoadDirections:
	.string "Address office. Northeast. Yellow\nroof.\pThe woman by the south path lets\nyour POKéMON rest.$"
Returns_Text_Registrar:
	.string "ABSENTIA? Yes.\pWe've still got the postcode.\nIt's been shouting in the grass.\pBring it in. Little ball east of\nthe path, south of this office.\pThen I can send you there.$"
Returns_Text_AddressReminder:
	.string "Little ball in the eastern grass.\nSouth of this office.\pDon't read it aloud.\nYour mouth will get deliveries.$"
Returns_Text_Address:
	.string "A small voice reads out the\naddress of your teeth.$"
Returns_Text_AddressCollected:
	.string "You fold up the address.\pSomething inside says upstairs.\pTake it to the address office.$"
Returns_Text_AddressUnclaimed:
	.string "ABSENTIA, it says.\pThe rest is breathing.\pAsk at the address office first.$"
Returns_Text_AddressGone:
	.string "A damp square where it was.$"
Returns_Text_RegisterAddress:
	.string "That's it.\pThe clerk puts a finger on it.\nThe shouting stops.\pHere. Five empty addresses.\nYou can keep POKéMON in them.$"
Returns_Text_VisitCity:
	.string "I can send you to ABSENTIA now.\pThe southern path brings you back\nto EXIT ROAD.\pGo there?$"
Returns_Text_Rest:
	.string "Let them sit down a minute.\pNo charge. It's a public minute.\pRest your living POKéMON?$"
Returns_Text_Rested:
	.string "There.\pThe dead ones are still dead.$"
Returns_Text_Waiting:
	.string "I moved house.\pIt's following at a distance.$"
Returns_Text_CityResident:
	.string "You're standing in my kitchen.\pI've put the walls away.\pThe rest of the city went south\nin a removal van.\pI've still got a bath.\nOver there by the pond.\pThis is as far as the road goes\nfor now. You can save here.\pThe southern path leads back\nto EXIT ROAD.$"
Returns_Text_Bath:
	.string "I'm having a bath.\pPlease stop being a window.$"
