import { CheckCircle2, CircleHelp } from 'lucide-react'

export type ToastKind = 'success' | 'removal' | 'error'

export type ToastMessage = {
  id: number
  message: string
  kind: ToastKind
  exiting: boolean
}

export function ToastNotification({ toast }: { toast: ToastMessage }) {
  const Icon = toast.kind === 'error' ? CircleHelp : CheckCircle2

  return (
    <div
      className={`store-toast toast-${toast.kind}${toast.exiting ? ' is-exiting' : ''}`}
      role={toast.kind === 'error' ? 'alert' : 'status'}
      aria-live={toast.kind === 'error' ? 'assertive' : 'polite'}
      aria-atomic="true"
    >
      <Icon size={19} aria-hidden="true" />
      <span>{toast.message}</span>
    </div>
  )
}
