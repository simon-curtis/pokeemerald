import { Toast, ToastClose, ToastDescription, ToastRegion, ToastTitle, toast } from '@ui-sdk/react/toast'

function Notices() {
  return (
    <ToastRegion side="bottom" align="end" aria-label="Notifications" className="flex w-80 flex-col gap-2 p-3">
      {() => (
        <Toast className="relative rounded-lg border border-edge bg-panel p-3 pr-8 text-ink shadow-xl shadow-black/30 data-[type=error]:border-danger data-[type=success]:border-good">
          <ToastTitle className="text-xs font-semibold" />
          <ToastDescription className="mt-0.5 text-xs break-words text-muted" />
          <ToastClose aria-label="Dismiss" className="absolute top-2 right-2 cursor-pointer text-muted hover:text-ink">
            ×
          </ToastClose>
        </Toast>
      )}
    </ToastRegion>
  )
}

function reported<Result>(work: Promise<Result>, success?: string): Promise<Result | undefined> {
  return work.then(
    (result) => {
      if (success) toast.success(success)
      return result
    },
    (error: unknown) => {
      toast.error(error instanceof Error ? error.message : String(error))
      return undefined
    },
  )
}

function announced<Result>(work: Promise<Result>, success?: string): Promise<Result> {
  return work.then(
    (result) => {
      if (success) toast.success(success)
      return result
    },
    (error: unknown) => {
      toast.error(error instanceof Error ? error.message : String(error))
      throw error
    },
  )
}

export { announced, Notices, reported, toast }
