@ LOW WATER. All narrative and progression live in this package.
Lowwater_Initialize::
	setvar VAR_UNUSED_0x40FA, 0
	setvar VAR_UNUSED_0x40F9, 0
	setflag FLAG_SYS_CLOCK_SET
	setflag FLAG_SYS_B_DASH
	end
Lowwater_Haven_MapScripts::
	map_script MAP_SCRIPT_ON_LOAD, Lowwater_MigrateCheckpoint
	map_script MAP_SCRIPT_ON_FRAME_TABLE, Lowwater_ArrivalTable
	.byte 0
Lowwater_ArrivalTable:
	map_script_2 VAR_UNUSED_0x40FA, 0, Lowwater_Arrival
	.2byte 0
Lowwater_Arrival:
	lockall
	setvar VAR_UNUSED_0x40FA, 1
	msgbox Lowwater_Text_Arrival, MSGBOX_DEFAULT
	releaseall
	end
Lowwater_Station_MapScripts::
	.byte 0
Lowwater_Clinic_MapScripts::
	.byte 0
Lowwater_NorthTrack_MapScripts::
	.byte 0
Lowwater_Shelter_MapScripts::
	.byte 0
Lowwater_Mara::
	lock
	faceplayer
	goto_if_ge VAR_UNUSED_0x40FA, 4, Lowwater_MaraAfter
	goto_if_eq VAR_UNUSED_0x40FA, 3, Lowwater_Report
	goto_if_eq VAR_UNUSED_0x40FA, 2, Lowwater_MaraTask
	msgbox Lowwater_Text_Mara, MSGBOX_DEFAULT
	release
	end
Lowwater_MaraTask:
	msgbox Lowwater_Text_Task, MSGBOX_DEFAULT
	release
	end
Lowwater_Report:
	setvar VAR_0x8004, 2
	special StoryCheckRoomCheckpoint
	goto_if_eq VAR_RESULT, FALSE, Lowwater_WaitForTeam
	msgbox Lowwater_Text_Report, MSGBOX_DEFAULT
	setvar VAR_UNUSED_0x40FA, 4
	release
	end
Lowwater_MaraAfter:
	msgbox Lowwater_Text_After, MSGBOX_DEFAULT
	release
	end
Lowwater_Gate::
	lock
	faceplayer
	goto_if_lt VAR_UNUSED_0x40FA, 2, Lowwater_GateUnready
	setvar VAR_0x8004, 1
	special StoryCheckRoomCheckpoint
	goto_if_eq VAR_RESULT, FALSE, Lowwater_WaitForTeam
	warp MAP_LOWWATER_NORTHTRACK, 0
	waitstate
	release
	end
Lowwater_GateUnready:
	msgbox Lowwater_Text_Gate, MSGBOX_DEFAULT
	release
	end
Lowwater_WaitForTeam:
	msgbox Lowwater_Text_WaitForTeam, MSGBOX_DEFAULT
	release
	end
Lowwater_Resident::
	msgbox Lowwater_Text_Resident, MSGBOX_NPC
	end
Lowwater_Mother::
	msgbox Lowwater_Text_Mother, MSGBOX_NPC
	end
Lowwater_Keeper::
	msgbox Lowwater_Text_Keeper, MSGBOX_NPC
	end
Lowwater_ChooseTreecko::
	setvar VAR_0x8004, SPECIES_TREECKO
	goto Lowwater_Choose
Lowwater_ChooseTorchic::
	setvar VAR_0x8004, SPECIES_TORCHIC
	goto Lowwater_Choose
Lowwater_ChooseMudkip::
	setvar VAR_0x8004, SPECIES_MUDKIP
	goto Lowwater_Choose
Lowwater_Choose:
	lock
	goto_if_ge VAR_UNUSED_0x40FA, 2, Lowwater_Chosen
	msgbox Lowwater_Text_Rules, MSGBOX_DEFAULT
	bufferspeciesname STR_VAR_1, VAR_0x8004
	msgbox Lowwater_Text_Choose, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, NO, Lowwater_Decline
	givemon VAR_0x8004, 7, ITEM_NONE
	setvar VAR_UNUSED_0x40FA, 2
	setflag FLAG_SYS_POKEMON_GET
	giveitem ITEM_POKE_BALL, 5
	giveitem ITEM_POTION, 3
	giveitem ITEM_ANTIDOTE, 2
	msgbox Lowwater_Text_Partner, MSGBOX_DEFAULT
	release
	end
Lowwater_Decline:
	release
	end
Lowwater_Chosen:
	msgbox Lowwater_Text_Chosen, MSGBOX_DEFAULT
	release
	end
Lowwater_Nurse::
	lock
	faceplayer
	msgbox Lowwater_Text_Nurse, MSGBOX_YESNO
	goto_if_eq VAR_RESULT, NO, Lowwater_Decline
	special HealPlayerParty
	msgbox Lowwater_Text_Healed, MSGBOX_DEFAULT
	release
	end
Lowwater_Patient::
	msgbox Lowwater_Text_Patient, MSGBOX_NPC
	end
Lowwater_TrailMarker::
	msgbox Lowwater_Text_TrailMarker, MSGBOX_NPC
	end
Lowwater_Scout::
	lock
	faceplayer
	goto_if_ge VAR_UNUSED_0x40FA, 3, Lowwater_ScoutAfter
	msgbox Lowwater_Text_Scout, MSGBOX_DEFAULT
	release
	end
Lowwater_ScoutAfter:
	msgbox Lowwater_Text_ScoutAfter, MSGBOX_DEFAULT
	release
	end
Lowwater_Radio::
	lock
	goto_if_ge VAR_UNUSED_0x40FA, 3, Lowwater_RadioAfter
	goto_if_lt VAR_UNUSED_0x40FA, 2, Lowwater_RadioUnready
	msgbox Lowwater_Text_Radio, MSGBOX_DEFAULT
	closemessage
	setwildbattle SPECIES_POOCHYENA, 4, ITEM_NONE
	dowildbattle
	specialvar VAR_RESULT, GetBattleOutcome
	goto_if_eq VAR_RESULT, B_OUTCOME_WON, Lowwater_Record
	goto_if_eq VAR_RESULT, B_OUTCOME_CAUGHT, Lowwater_Record
	release
	end
Lowwater_Record:
	setvar VAR_UNUSED_0x40FA, 3
	msgbox Lowwater_Text_Record, MSGBOX_DEFAULT
	release
	end
Lowwater_RadioAfter:
	msgbox Lowwater_Text_RadioAfter, MSGBOX_DEFAULT
	release
	end
Lowwater_RadioUnready:
	msgbox Lowwater_Text_RadioUnready, MSGBOX_DEFAULT
	release
	end
Lowwater_BackToHaven::
	lockall
	warp MAP_LOWWATER_HAVEN, 28, 12
	waitstate
	releaseall
	end

Lowwater_Text_Arrival:
	.string "MARA: The river has stopped rising.\nFor now.\pOur patrol missed its check-in.\nTwo people. One radio.\pI can't leave the evacuation here.\nI need you to reach their shelter.\pChoose a partner at the STATION,\nsouthwest of the floodwater.\pThen take the northeast checkpoint\nto NORTH TRACK.$"
Lowwater_Text_Mara:
	.string "The STATION is southwest.\nThey have three trained partners.\pDon't go out alone.$"
Lowwater_Text_Task:
	.string "MARA: Use the northeast checkpoint.\nThe shelter is north along the track.\pBring back the patrol's field log.\nIf they're hurt, mark the location.\pDon't try to carry anyone alone.$"
Lowwater_Text_Report:
	.string "MARA reads the field log twice.\pMARA: The floodgates opened at six.\nThe storm reached us after seven.\pShe puts the log inside her coat.\pI'll send a stretcher for ELLIS.\nYou did the right thing coming back.\pWe can't use the eastern bridge.\nSomeone knew that before we did.\pRest here. We leave for the control\nstation when the others are ready.$"
Lowwater_Text_After:
	.string "MARA: ELLIS is being brought in.\nThe bridge route is closed.\pThe control station is our next stop.\nWe need to know who opened the gates.\pThis opening chapter ends here.\nYou can save and explore the valley.$"
Lowwater_Text_Gate:
	.string "The track isn't safe without a\nPOKéMON. Go to the STATION first.$"
Lowwater_Text_Resident:
	.string "The water reached the windows.\pI left the upstairs light on.\nI keep looking for it.$"
Lowwater_Text_Mother:
	.string "My son is sleeping in the clinic.\nHe won't let go of his shoes.\pWe're staying near the door tonight.$"
Lowwater_Text_Keeper:
	.string "These three have worked with us.\nTREECKO, TORCHIC and MUDKIP.\pChoose one. I'll give you supplies.\pOut there, a death is permanent.\nThe clinic can only help survivors.\pCatch one wild POKéMON per area.\nThe first species you meet is yours.\pIf it escapes, you can try that\nspecies again. Gifts don't count.\pIn a SOULBOND room, a death also\nkills your friends' matching partner.$"
Lowwater_Text_Choose:
	.string "{STR_VAR_1} watches you.\nTake this partner?$"
Lowwater_Text_Partner:
	.string "Keep the medicine where you can\nreach it. POTIONS restore 20 HP.\pThe clinic is southeast if you need\nrest before leaving.\pThe northeast checkpoint leads to\nNORTH TRACK and the patrol shelter.$"
Lowwater_Text_Chosen:
	.string "The remaining partners are needed\nfor the evacuation.$"
Lowwater_Text_Nurse:
	.string "I can treat your living POKéMON.\nThere's no charge.\pShall I examine them?$"
Lowwater_Text_Healed:
	.string "Your surviving POKéMON are rested.\pCome back before their injuries\nget worse.$"
Lowwater_Text_Patient:
	.string "They counted us at the school.\nThen again when we got here.\pThere were fewer the second time.$"
Lowwater_Text_TrailMarker:
	.string "The shelter is north of here.\nYellow roof, east of the path.\pI've been told to keep this track\nclear for the stretcher team.$"
Lowwater_Text_Scout:
	.string "ELLIS: My ankle. I can't stand.\pNIA went to check the bridge.\nI haven't heard her since.\pA POOCHYENA followed me inside.\nIt's cornered by our field kit.\pKeep your partner close. The kit's\nat the back, on the right.$"
Lowwater_Text_ScoutAfter:
	.string "ELLIS: Take the log to MARA.\nTell her I can wait here.\pIf she sends someone for NIA,\ntell them not to use the bridge.$"
Lowwater_Text_Radio:
	.string "The field kit lies under torn cloth.\pA POOCHYENA bares its teeth.\nThere is no room to pass.$"
Lowwater_Text_Record:
	.string "You recover the patrol's field log.\p06:10. Floodgate alarm heard.\nNo rain at the upper station.\p07:05. Water across the eastern road.\nBridge supports damaged.\pThe next page is too wet to read.\pTake the log to MARA in HAVEN.\nThe southern track leads back.$"
Lowwater_Text_RadioAfter:
	.string "The radio battery is dead.\nYou have the field log.$"
Lowwater_Text_RadioUnready:
	.string "A wild POKéMON is inside.\nYou need a partner before entering.$"

Lowwater_Text_Rules:
	.string "Deaths are permanent. If your whole\nparty dies, the run ends.\pYou may catch one wild POKéMON per\narea, limited to the first species.\pYou can retry that species until\nyou catch one. Gifts don't count.\pIn a shared SOULBOND room, a death\nalso kills the matching partners.$"

Lowwater_Text_WaitForTeam:
	.string "We need the whole team here.\pOthers in your room have not reached\nthis checkpoint yet.\pYou can explore while you wait.\nSpeak to me again when they arrive.$"

Lowwater_MigrateCheckpoint:
	goto_if_lt VAR_UNUSED_0x40FA, 4, Lowwater_MigrationDone
	setvar VAR_UNUSED_0x40F9, 2
Lowwater_MigrationDone:
	end

@ Building labels are readable where their sign graphics appear.
Lowwater_SignStation::
	msgbox Lowwater_Text_SignStation, MSGBOX_SIGN
	end
Lowwater_Text_SignStation:
	.string "STATION\nPartners and emergency supplies.$"
Lowwater_SignClinic::
	msgbox Lowwater_Text_SignClinic, MSGBOX_SIGN
	end
Lowwater_Text_SignClinic:
	.string "HAVEN CLINIC\nWalk-in treatment. No charge.$"
Lowwater_SignCheckpoint::
	msgbox Lowwater_Text_SignCheckpoint, MSGBOX_SIGN
	end
Lowwater_Text_SignCheckpoint:
	.string "NORTH TRACK\nReport to the checkpoint keeper.$"
Lowwater_SignShelter::
	msgbox Lowwater_Text_SignShelter, MSGBOX_SIGN
	end
Lowwater_Text_SignShelter:
	.string "PATROL SHELTER\nKeep the entrance clear.$"

Lowwater_WestHouse_MapScripts::
	.byte 0
Lowwater_Lodging_MapScripts::
	.byte 0
