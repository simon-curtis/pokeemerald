#include "global.h"
#include "field_message_box.h"
#include "menu.h"
#include "script.h"
#include "task.h"
#include "text.h"
#include "window.h"

static const u8 sInsuranceTerms[][40] =
{
    _("TERMS AND CONDITIONS"),
    _("Please retain your receipt."),
    _("Receipts are not provided."),
    _("Coverage begins yesterday."),
    _("Coverage ends yesterday."),
    _("Claims must arrive tomorrow."),
    _("Teeth are separate bones."),
    _("Separate bones are excluded."),
    _("Attached bones are separate."),
    _("Illness requires good health."),
    _("Injury requires prior injury."),
    _("Prior injuries are excluded."),
    _("Water damage includes blood."),
    _("Blood is not a receipt."),
    _("Death must be pre-approved."),
    _("Approval requires breathing."),
    _("Breathing voids approval."),
    _("Nurses sold separately."),
    _("Hospitals sold separately."),
    _("This policy is not accepted."),
    _("Acceptance is not coverage."),
    _("Coverage is not treatment."),
    _("Refunds require a receipt."),
    _("Thank you for reading."),
};

// Four frames per line, independent of text-speed settings or button input.
static void Task_InsuranceTerms(u8 taskId)
{
    struct Task *task = &gTasks[taskId];
    u16 frame = task->data[0]++;
    ScrollWindow(0, 0, 4, PIXEL_FILL(1));
    if (frame % 4 == 0 && frame / 4 < ARRAY_COUNT(sInsuranceTerms))
        AddTextPrinterParameterized(0, FONT_NORMAL, sInsuranceTerms[frame / 4], 0, 16, TEXT_SKIP_DRAW, NULL);
    CopyWindowToVram(0, COPYWIN_GFX);
    if (frame >= (ARRAY_COUNT(sInsuranceTerms) + 2) * 4)
    {
        HideFieldMessageBox();
        DestroyTask(taskId);
        ScriptContext_Enable();
    }
}

void ShowInsuranceTerms(void)
{
    LoadMessageBoxAndBorderGfx();
    FillWindowPixelBuffer(0, PIXEL_FILL(1));
    DrawDialogueFrame(0, TRUE);
    CreateTask(Task_InsuranceTerms, 80);
}
