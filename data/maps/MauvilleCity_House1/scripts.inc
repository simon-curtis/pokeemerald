MauvilleCity_House1_MapScripts::
	.byte 0

MauvilleCity_House1_EventScript_RockSmashDude::
	lock
	faceplayer
	goto_if_set FLAG_RECEIVED_HM_ROCK_SMASH, MauvilleCity_House1_EventScript_ReceivedRockSmash
	msgbox MauvilleCity_House1_Text_ImRockSmashDudeTakeThis, MSGBOX_DEFAULT
	giveitem ITEM_HM_ROCK_SMASH
	setflag FLAG_RECEIVED_HM_ROCK_SMASH
	setflag FLAG_HIDE_ROUTE_111_ROCK_SMASH_TIP_GUY
	msgbox MauvilleCity_House1_Text_ExplainRockSmash, MSGBOX_DEFAULT
	release
	end

MauvilleCity_House1_EventScript_ReceivedRockSmash::
	msgbox MauvilleCity_House1_Text_MonCanFlyOutOfSmashedRock, MSGBOX_DEFAULT
	release
	end

MauvilleCity_House1_Text_ImRockSmashDudeTakeThis:
	.string "Rocks are soft inside.\pThe hard bit goes all the way through,\nso it's difficult to check.\pTake this HM. It's ROCK SMASH.$"

MauvilleCity_House1_Text_ExplainRockSmash:
	.string "Teach ROCK SMASH to a POKéMON. With the\nDYNAMO BADGE, you can break cracked\procks blocking your path.\pThe pieces are still rocks. You haven't\nreduced the number of rocks at all.$"

MauvilleCity_House1_Text_MonCanFlyOutOfSmashedRock:
	.string "Sometimes a POKéMON comes out when you\nsmash a rock.\pThey don't get their deposit back.$"

