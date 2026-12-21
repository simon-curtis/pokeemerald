#include "constants/maps.h"
	.include "asm/macros/event.inc"

	.section script_data, "aw", %progbits

gStdScripts::
	.4byte Std_MsgboxNPC
gStdScripts_End::

	.include "data/maps/TownA/scripts.inc"
	.include "data/maps/RouteB/scripts.inc"
	.include "data/maps/HouseC/scripts.inc"
	.include "data/maps/HouseD/scripts.inc"

	.include "data/scripts/std_msgbox.inc"
	.include "data/scripts/new_game.inc"

Common_EventScript_Shared::
	return

	.include "data/scripts/pkmn_center_nurse.inc"
	.include "data/scripts/plot.inc"
	.include "data/scripts/engine_feature.inc"
	.include "data/text/pkmn_center_nurse.inc"
	.include "data/text/plot.inc"
