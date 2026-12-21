const struct Trainer gTrainers[] = {
    [TRAINER_NONE] =
    {
        .trainerName = _(""),
        .partySize = 0,
    },

    [TRAINER_RIVAL] =
    {
        .trainerName = _("RIVAL"),
        .party = NO_ITEM_DEFAULT_MOVES(sParty_Rival),
    },

    [TRAINER_YOUNGSTER] =
    {
        .trainerName = _("JOEY"),
        .party = NO_ITEM_DEFAULT_MOVES(sParty_Youngster),
    },
};
