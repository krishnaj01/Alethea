import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { FiAlertTriangle, FiLoader } from 'react-icons/fi'

/**
 * Confirmation dialog for destructive actions.
 *
 * `onConfirm` may be async: while it runs the dialog shows a spinner and
 * can't be dismissed; if it throws, the dialog stays open with an inline
 * error so the user can retry or cancel. On success the parent closes it
 * (by setting `open` to false, typically from `onClose`).
 */
export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  busyLabel = 'Deleting…',
  onConfirm,
  onClose,
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const cancelRef = useRef(null)

  // Reset state each time the dialog opens; focus Cancel (the safe choice)
  useEffect(() => {
    if (!open) return
    setBusy(false)
    setError(null)
    cancelRef.current?.focus()
  }, [open])

  // Escape closes (unless a request is in flight)
  useEffect(() => {
    if (!open) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !busy) onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, busy, onClose])

  if (!open) return null

  const handleConfirm = async () => {
    setBusy(true)
    setError(null)
    try {
      await onConfirm()
      onClose()
    } catch (err) {
      setError(err?.response?.data?.detail || 'Something went wrong. Please try again.')
      setBusy(false)
    }
  }

  return createPortal(
    <div
      className="animate-modal-backdrop fixed inset-0 z-[100] flex items-center justify-center bg-black/50 px-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        // Close only on a click that starts on the backdrop itself
        if (e.target === e.currentTarget && !busy) onClose()
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        aria-describedby="confirm-modal-message"
        className="animate-modal-in w-full max-w-sm rounded-2xl border border-border bg-surface p-6 shadow-soft"
      >
        <div className="flex gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-500/10 text-red-500">
            <FiAlertTriangle size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 id="confirm-modal-title" className="text-base font-semibold text-ink">
              {title}
            </h2>
            <div id="confirm-modal-message" className="mt-1.5 text-sm leading-relaxed text-ink-muted">
              {message}
            </div>
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface-raised disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={busy}
            className="flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-70"
          >
            {busy && <FiLoader size={14} className="animate-spin" />}
            {busy ? busyLabel : error ? 'Try again' : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}
