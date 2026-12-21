import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@ui-sdk/react/alert-dialog'
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@ui-sdk/react/dialog'
import type { ReactNode } from 'react'
import { announced } from './notices'
import { button, dangerButton, primaryButton } from './styles'

const backdrop = 'fixed inset-0 bg-black/45'
const surface =
  'grain fixed inset-0 m-auto flex h-fit max-h-[85vh] flex-col gap-3 rounded-xl border border-edge bg-panel p-4 text-ink shadow-2xl shadow-black/40 outline-none'

interface ModalProps {
  open: boolean
  title: string
  description?: string
  width?: string
  confirm: string
  success?: string
  disabled?: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => Promise<unknown>
  children: ReactNode
}

interface FrameProps {
  open: boolean
  title: string
  description?: string
  width?: string
  onOpenChange: (open: boolean) => void
  children: ReactNode
  actions: ReactNode
}

function Frame({ open, title, description, width = 'w-[28rem]', onOpenChange, children, actions }: FrameProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => onOpenChange(next)}>
      <DialogBackdrop className={backdrop} />
      <DialogContent className={`${surface} ${width}`}>
        <DialogTitle className="text-sm font-semibold">{title}</DialogTitle>
        {description && <DialogDescription className="text-xs text-muted">{description}</DialogDescription>}
        <div className="flex min-h-0 flex-col gap-2 overflow-y-auto p-0.5">{children}</div>
        <div className="flex justify-end gap-2 pt-1">{actions}</div>
      </DialogContent>
    </Dialog>
  )
}

function Modal({ confirm, success, disabled, onConfirm, ...frame }: ModalProps) {
  return (
    <Frame
      {...frame}
      actions={
        <>
          <DialogClose className={button}>Cancel</DialogClose>
          <DialogClose
            value="confirm"
            disabled={disabled}
            action={() => announced(onConfirm(), success)}
            className={`${primaryButton} data-pending:opacity-60`}
          >
            {confirm}
          </DialogClose>
        </>
      }
    />
  )
}

function Confirm({
  open,
  title,
  description,
  confirm,
  onOpenChange,
  onConfirm,
}: {
  open: boolean
  title: string
  description: string
  confirm: string
  onOpenChange: (open: boolean) => void
  onConfirm: () => Promise<unknown> | void
}) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => onOpenChange(next)}>
      <AlertDialogBackdrop className={backdrop} />
      <AlertDialogContent className={`${surface} w-96`}>
        <AlertDialogTitle className="text-sm font-semibold">{title}</AlertDialogTitle>
        <AlertDialogDescription className="text-xs text-muted">{description}</AlertDialogDescription>
        <div className="flex justify-end gap-2 pt-1">
          <AlertDialogClose className={button}>Cancel</AlertDialogClose>
          <AlertDialogClose value="confirm" action={() => announced(Promise.resolve(onConfirm()))} className={`${dangerButton} data-pending:opacity-60`}>
            {confirm}
          </AlertDialogClose>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export { Confirm, Frame, Modal }
