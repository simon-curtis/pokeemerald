	.macro msgbox text:req, type=MSGBOX_DEFAULT
	.endm

	.macro call destination:req
	.endm

	.macro goto destination:req
	.endm

	.macro goto_if_eq a:req, b, c
	.endm

	.macro end
	.endm

	.macro return
	.endm

	.macro lock
	.endm

	.macro faceplayer
	.endm

	.macro release
	.endm

	.macro message text:req
	.endm

	.macro waitmessage
	.endm

	.macro waitbuttonpress
	.endm

	.macro setflag flag:req
	.endm

	.macro setvar destination:req, value:req
	.endm

	.macro showmonpic species:req, x:req, y:req
	.endm

	.macro hidemonpic
	.endm

	.macro givemon species:req, level:req, item=ITEM_NONE
	.endm

	.macro applymovement localId:req, movements:req
	.endm

	.macro walkto localId:req, x:req, y:req
	.endm

	.macro waitmovement localId=LOCALID_NONE
	.endm

	.macro warp map:req, a, b, c
	.endm

MSGBOX_NPC = 2
MSGBOX_SIGN = 3
MSGBOX_DEFAULT = 4
