OldaleTown_House2_MapScripts::
	.byte 0

OldaleTown_House2_EventScript_Woman::
	goto_if_set FLAG_LOOTED_OLDALE_MEDICINE, OldaleTown_House2_EventScript_MoneyGone
	msgbox OldaleTown_House2_Text_PokemonLevelUp, MSGBOX_NPC
	end

OldaleTown_House2_EventScript_Man::
	msgbox OldaleTown_House2_Text_YoullGoFurtherWithStrongPokemon, MSGBOX_NPC
	end

OldaleTown_House2_Text_PokemonLevelUp:
	.string "The medicine money is in the drawer by\nthe sink.\pI put HEART MEDICINE on it so nobody\nmistakes it for holiday money.$"

OldaleTown_House2_Text_YoullGoFurtherWithStrongPokemon:
	.string "Mum says if she stops moving I should\nfetch the nurse.\pThe nurse says I should fetch my wallet\nfirst.$"


OldaleTown_House2_EventScript_MoneyGone::
	msgbox OldaleTown_House2_Text_MoneyGone, MSGBOX_NPC
	end

OldaleTown_House2_Text_MoneyGone:
	.string "The money has gone.\pI have moved tomorrow's tablet to next\nThursday.$"
