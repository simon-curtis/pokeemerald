LittlerootTown_PackingHouse_MapScripts::
	map_script MAP_SCRIPT_ON_LOAD, PackingHouse_OnLoad
	.byte 0

PackingHouse_OnLoad:
	setmetatile 4, 1, METATILE_InsideOfTruck_ExitLight_Top, FALSE
	setmetatile 4, 2, METATILE_InsideOfTruck_ExitLight_Mid, FALSE
	setmetatile 4, 3, METATILE_InsideOfTruck_ExitLight_Bottom, FALSE
	end

PackingHouse_EventScript_InsideBirch::
	msgbox PackingHouse_Text_InsideBirch, MSGBOX_NPC
	end

PackingHouse_EventScript_PackedBirch::
	msgbox PackingHouse_Text_PackedBirch, MSGBOX_NPC
	end

PackingHouse_Text_InsideBirch:
	.string "BIRCH: You're inside the house.\pThe house is inside the truck.\pThe truck is inside GERALD.$"

PackingHouse_Text_PackedBirch:
	.string "GERALD: Get out.\pI need to be sick and there's\na whole town in the way.$"
