// Full mGBA integration regression; run via test_birch_follower.py.
#include "follower_test_symbols.h"
#include <assert.h>
#include <mgba-util/vfs.h>
#include <mgba/core/core.h>
#include <mgba/core/log.h>
#include <mgba/core/serialize.h>
#include <stdio.h>
#include <stdlib.h>
static void quiet(struct mLogger *l, int cat, enum mLogLevel level, const char *fmt, va_list args)
{
}
static struct mLogger logger = {.log = quiet};
static struct mCore *c;
static unsigned pixels[240 * 160];
static void check_safe_frame(void);
static void tick(void)
{
    c->runFrame(c);
    check_safe_frame();
}
static void frames(int n)
{
    for (int i = 0; i < n; i++)
        tick();
}
static unsigned save(void) { return c->busRead32(c, S_gSaveBlock1Ptr); }
static void var(int id, int val) { c->busWrite16(c, save() + 0x139c + (id - 0x4000) * 2, val); }
static void loadmap(int group, int num, int x, int y)
{
    unsigned sb = save();
    c->busWrite8(c, sb + 4, group);
    c->busWrite8(c, sb + 5, num);
    c->busWrite8(c, sb + 6, 255);
    c->busWrite16(c, sb, x);
    c->busWrite16(c, sb + 2, y);
    c->busWrite32(c, S_gFieldCallback, S_FieldCB_WarpExitFadeFromBlack | 1);
    c->busWrite32(c, S_gFieldCallback2, 0);
    c->busWrite32(c, S_gMain + 4, S_CB2_LoadMap | 1);
}
static unsigned follower(void)
{
    for (int i = 0; i < 16; i++)
    {
        unsigned o = S_gObjectEvents + i * 36;
        if ((c->busRead8(c, o) & 1) && c->busRead8(c, o + 6) == 0x52)
            return o;
    }
    return 0;
}
static unsigned player(void)
{
    for (int i = 0; i < 16; i++)
    {
        unsigned o = S_gObjectEvents + i * 36;
        if ((c->busRead32(c, o) & 0x10001) == 0x10001)
            return o;
    }
    assert(0);
    return 0;
}
static int px(void) { return c->busRead16(c, player() + 0x10) - 7; }
static int py(void) { return c->busRead16(c, player() + 0x12) - 7; }
static int strict_gap, visible_frames;
static void check_present(void)
{
    assert(follower());
}
// Independent visible bounding-box check, including larger NPC sprites (the trucks).
static void rect(unsigned object, int *r)
{
    unsigned sprite = S_gSprites + c->busRead8(c, object + 4) * 68;
    int cx = (signed char)c->busRead8(c, sprite + 0x28);
    int cy = (signed char)c->busRead8(c, sprite + 0x29);
    r[0] = (short)c->busRead16(c, sprite + 0x20) + (short)c->busRead16(c, sprite + 0x24) + cx;
    r[1] = (short)c->busRead16(c, sprite + 0x22) + (short)c->busRead16(c, sprite + 0x26) + cy;
    r[2] = r[0] - 2 * cx;
    r[3] = r[1] - 2 * cy;
}
static int visible(unsigned o)
{
    unsigned sprite = S_gSprites + c->busRead8(c, o + 4) * 68;
    return (c->busRead8(c, o) & 1) && !(c->busRead8(c, o + 1) & 0x20) &&
           !(c->busRead8(c, sprite + 0x3e) & 4);
}
static void check_no_sprite_overlap(void)
{
    unsigned f = follower();
    if (!f || !visible(f))
        return;
    int a[4], b[4];
    rect(f, a);
    for (int i = 0; i < 16; i++)
    {
        unsigned o = S_gObjectEvents + i * 36;
        if (o == f || !visible(o))
            continue;
        rect(o, b);
        if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3])
        {
            fprintf(stderr, "Visible Birch overlaps object %d at player %d,%d\n", i, px(), py());
            assert(0);
        }
    }
}
static void check_safe_frame(void)
{
    unsigned sb = c->busRead32(c, S_gSaveBlock1Ptr);
    if (sb < 0x02000000 || sb >= 0x02040000 || c->busRead8(c, sb + 4) != 0 ||
        c->busRead8(c, sb + 5) != 9 || c->busRead32(c, S_gMain + 4) != (S_CB2_Overworld | 1))
        return;
    unsigned f = follower();
    if (strict_gap) assert(f && visible(f));
    if (!f || !visible(f))
        return;
    visible_frames++;
    check_no_sprite_overlap();
    // Independent map geometry: three houses and Birch's lab, inclusive tile bounds.
    const int buildings[][4] = {{3, 7, 7, 11}, {4, 20, 8, 24}, {22, 3, 28, 7}, {23, 20, 27, 24}};
    const int doors[][2] = {{6, 11}, {5, 24}, {26, 7}, {24, 24}};
    for (int pos = 0; pos < 2; pos++)
    {
        int x = c->busRead16(c, f + 0x10 + pos * 4) - 7,
            y = c->busRead16(c, f + 0x12 + pos * 4) - 7;
        for (int b = 0; b < 4; b++)
        {
            if (x >= buildings[b][0] && x <= buildings[b][2] && y >= buildings[b][1] &&
                y - 1 <= buildings[b][3])
            {
                fprintf(
                    stderr,
                    "Building overlap: Birch endpoint %d at %d,%d building %d player %d,%d cb=%x\n",
                    pos, x, y, b, px(), py(), c->busRead32(c, S_gMain + 4));
                assert(0);
            }
            assert(!(x >= doors[b][0] - 1 && x <= doors[b][0] + 1 && y >= doors[b][1] - 1 &&
                     y - 1 <= doors[b][1] + 1));
        }
    }
}
static void check_position(void)
{
    check_safe_frame();
    unsigned o = follower();
    assert(o);
    if (strict_gap)
    {
        assert(visible(o));
        int x = c->busRead16(c, o + 0x10) - 7, y = c->busRead16(c, o + 0x12) - 7;
        if (abs(x - px()) + abs(y - py()) != 3)
            fprintf(stderr, "Gap: player %d,%d Birch %d,%d\n", px(), py(), x, y);
        assert(abs(x - px()) + abs(y - py()) == 3);
    }
}
static void set_flag(int flag)
{
    unsigned addr = save() + 0x1270 + flag / 8;
    c->busWrite8(c, addr, c->busRead8(c, addr) | (1 << (flag % 8)));
}
static unsigned fact_man(void)
{
    for (int i = 0; i < 16; i++)
    {
        unsigned o = S_gObjectEvents + i * 36;
        if ((c->busRead8(c, o) & 1) && o != player() && o != follower())
            return o;
    }
    assert(0);
    return 0;
}
static void place_npc(unsigned o, int x, int y)
{
    unsigned sp = S_gSprites + c->busRead8(c, o + 4) * 68;
    int dx = x + 7 - c->busRead16(c, o + 0x10), dy = y + 7 - c->busRead16(c, o + 0x12);
    c->busWrite16(c, sp + 0x20, c->busRead16(c, sp + 0x20) + dx * 16);
    c->busWrite16(c, sp + 0x22, c->busRead16(c, sp + 0x22) + dy * 16);
    c->busWrite16(c, o + 0x10, x + 7);
    c->busWrite16(c, o + 0x12, y + 7);
    c->busWrite16(c, o + 0x14, x + 7);
    c->busWrite16(c, o + 0x16, y + 7);
    c->busWrite8(c, o + 1, (c->busRead8(c, o + 1) | 1) & ~0x20); // Visible and frozen fixture.
    c->busWrite8(c, o, c->busRead8(c, o) & ~0xc2);
}
static void step(int key)
{
    int x = px(), y = py();
    c->setKeys(c, key);
    for (int i = 0; i < 50; i++)
    {
        tick();
        if (px() != x || py() != y)
            break;
    }
    c->setKeys(c, 0);
    frames(40);
    if (px() == x && py() == y)
        printf("BLOCKED %d,%d key=%d\n", x, y, key);
    fflush(stdout);
    assert(px() != x || py() != y);
    check_position();
}
static void run_segment(int key, int tiles)
{
    int moved = 0, x = px(), y = py();
    c->setKeys(c, key | 2);
    for (int f = 0; f < 240 && moved < tiles; f++)
    {
        tick();
        if (px() != x || py() != y)
        {
            x = px();
            y = py();
            moved++;
        }
    }
    c->setKeys(c, 0);
    frames(60);
    assert(moved == tiles);
    check_position();
}
int main(int argc, char **argv)
{
    assert(argc == 2);
    mLogSetDefaultLogger(&logger);
    c = mCoreFind(argv[1]);
    assert(c && c->init(c));
    mCoreInitConfig(c, NULL);
    c->setVideoBuffer(c, pixels, 240);
    assert(mCoreLoadFile(c, argv[1]));
    c->reset(c);
    frames(300);
    c->busWrite32(c, S_gMain + 4, S_CB2_NewGame | 1);
    frames(600);

    var(0x4092, 7);
    var(0x4050, 1);
    var(0x408d, 3);
    loadmap(0, 9, 10, 3);
    frames(200);
    // Isolate the spacing contract from the intentionally crowded town.
    for (int i = 0; i < 16; i++)
    {
        unsigned o = S_gObjectEvents + i * 36;
        if ((c->busRead8(c, o) & 1) && o != player() && o != follower())
            place_npc(o, 0, 0);
    }
    check_present();
    strict_gap = 1;
    for (int i = 0; i < 5; i++)
        step(1 << 7);
    assert(visible_frames > 20);
    // Reverse repeatedly: Birch must retreat from his own position, remain
    // visible, and retain a spatial gap instead of replaying our footsteps.
    for (int i = 0; i < 4; i++) step(1 << 6);
    for (int i = 0; i < 4; i++) step(1 << 7);
    for (int i = 0; i < 4; i++) step(1 << 6);
    set_flag(0x8c0); // Running shoes: reversing at running speed must also stay visible.
    run_segment(1 << 7, 4);
    run_segment(1 << 6, 4);
    strict_gap = 0;
    // Approach Birch at 6,19: the southern house roof blocks retreat.
    // He must choose east or west instead.
    loadmap(0, 9, 7, 17);
    frames(200);
    for (int i = 0; i < 16; i++)
    {
        unsigned o = S_gObjectEvents + i * 36;
        if ((c->busRead8(c, o) & 1) && o != player() && o != follower()) place_npc(o, 0, 0);
    }
    unsigned f = follower();
    place_npc(f, 6, 19);
    c->busWrite8(c, f + 1, c->busRead8(c, f + 1) & ~1); // Unfreeze Birch.
    strict_gap = 1;
    step(1 << 5);
    assert(visible(f));
    assert(c->busRead16(c, f + 0x10) - 7 != 6);
    assert(c->busRead16(c, f + 0x12) - 7 == 19);
    strict_gap = 0;
    // A scripted NPC relocation still must never draw an overlapping frame.
    unsigned npc = fact_man();
    place_npc(npc, c->busRead16(c, f + 0x10) - 7, c->busRead16(c, f + 0x12) - 7);
    frames(30);
    check_safe_frame();
    puts("PASS: spatial three-tile gap, repeated reversals, retreat and sideways escape at a house");
    loadmap(0, 9, 6, 12);
    frames(200);
    check_present();
    // Walk away from the original spawn point, round corners, and back through Birch.
    for (int i = 0; i < 4; i++)
        step(1 << 4);
    step(1 << 7);
    for (int i = 0; i < 4; i++)
        step(1 << 5);
    step(1 << 7);
    for (int i = 0; i < 4; i++)
        step(1 << 4);
    for (int i = 0; i < 4; i++)
        step(1 << 5);
    for (int i = 0; i < 4; i++)
        step(1 << 4);
    frames(180);
    check_position();
    // Opening and closing START must not consume footsteps or move the follower.
    c->setKeys(c, 8);
    frames(3);
    c->setKeys(c, 0);
    frames(50);
    c->setKeys(c, 2);
    frames(3);
    c->setKeys(c, 0);
    frames(100);
    check_position();
    // OPTIONS rebuilds the field sprites on return; preserve safe positioning through that too.
    c->setKeys(c, 8);
    frames(3);
    c->setKeys(c, 0);
    frames(40);
    for (int i = 0; i < 4; i++)
    {
        c->setKeys(c, 1 << 7);
        frames(3);
        c->setKeys(c, 0);
        frames(24);
    }
    c->setKeys(c, 1);
    frames(3);
    c->setKeys(c, 0);
    frames(120);
    c->setKeys(c, 2);
    frames(3);
    c->setKeys(c, 0);
    frames(180);
    c->setKeys(c, 2);
    frames(3);
    c->setKeys(c, 0);
    frames(60);
    check_position();
    step(1 << 5);
    step(1 << 5);
    step(1 << 4);
    step(1 << 4);
    check_position();
    unsigned flagAddr = save() + 0x1270 + 0x8c0 / 8;
    c->busWrite8(c, flagAddr, c->busRead8(c, flagAddr) | (1 << (0x8c0 % 8)));
    run_segment(1 << 5, 4);
    run_segment(1 << 4, 4);
    loadmap(0, 9, 6, 20); // Passable roof lip, solid wall directly below.
    frames(200);
    int oldX = px(), oldY = py();
    c->setKeys(c, 1 << 7);
    frames(40);
    c->setKeys(c, 0);
    frames(40);
    assert(px() == oldX && py() == oldY);
    check_position();
    puts("PASS: position-based following, corners, backtracking through follower, idle gap, running, "
         "blocked steps, START and OPTIONS menus");
    fflush(stdout);
    loadmap(1, 2, 2, 7);
    frames(200);
    assert(!follower());
    loadmap(0, 9, 14, 10);
    frames(200);
    check_present();
    for (int i = 0; i < 4; i++)
        step(1 << 5);
    check_position();
    loadmap(0, 16, 6, 17);
    frames(200);
    assert(!follower());
    puts("PASS: absent indoors and on Route 101; safe placement on Littleroot reentry");
    var(0x4082, 2);
    var(0x408c, 2);
    var(0x4084, 3);
    set_flag(0x2b);
    const int door_tests[][5] = {
        {10, 12, 32, 4, 0}, {5, 26, 64, 1, 2}, {26, 11, 64, 3, 4}, {24, 26, 64, 1, 5}};
    for (int d = 0; d < 4; d++)
    {
        loadmap(0, 9, door_tests[d][0], door_tests[d][1]);
        frames(200);
        check_present();
        for (int n = 0; n < door_tests[d][3]; n++)
            step(door_tests[d][2]);
        c->setKeys(c, 1 << 6);
        for (int f = 0; f < 200 && c->busRead8(c, save() + 4) == 0; f++)
            tick();
        c->setKeys(c, 0);
        frames(200);
        assert(c->busRead8(c, save() + 4) == 1 && c->busRead8(c, save() + 5) == door_tests[d][4]);
        assert(!follower());
    }
    // Exercise the expanded map beyond the old 20-column limit.
    loadmap(0, 9, 23, 11);
    frames(200);
    check_present();
    strict_gap = 1;
    for (int i = 0; i < 4; i++) step(1 << 4);
    for (int i = 0; i < 4; i++) step(1 << 5);
    strict_gap = 0;
    puts("PASS: follower remains active beyond column 20 on the wider town");
    // Actual connected-map scrolling, not just a full map reload.
    set_flag(0x52); // Birch rescued: remove the original tutorial roadblock.
    loadmap(0, 9, 10, 5);
    frames(200);
    c->setKeys(c, 1 << 6);
    for (int f = 0; f < 240 && c->busRead8(c, save() + 5) == 9; f++)
        tick();
    c->setKeys(c, 0);
    frames(180);
    assert(c->busRead8(c, save() + 5) == 16);
    assert(!follower());
    printf("PASS: all four entrances stay accessible; connected-map exit removes follower; %d "
           "visible frames checked\n",
           visible_frames);
    return 0;
}
