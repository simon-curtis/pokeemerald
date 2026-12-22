#ifndef GUARD_TEST_START_H
#define GUARD_TEST_START_H

#define MAX_TEST_START_SETTINGS 128

enum
{
    TEST_START_FLAG,
    TEST_START_VAR,
    TEST_START_MON,
};

struct TestStartSetting
{
    u16 kind;
    u16 id;
    u32 value;
};

struct TestStart
{
    u8 marker[16];
    u8 active;
    s8 mapGroup;
    s8 mapNum;
    u8 facing;
    s8 x;
    s8 y;
    u16 settingCount;
    struct TestStartSetting settings[MAX_TEST_START_SETTINGS];
};

// Blank in every build. The map builder finds the marker and fills this in to start at a script.
extern const struct TestStart gTestStart;

void CB2_NewTestGame(void);

#endif // GUARD_TEST_START_H
