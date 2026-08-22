

import { useEffect, useRef, useState } from 'react'
import { FiSend, FiMessageSquare, FiFileText, FiMoreVertical, FiPaperclip } from 'react-icons/fi'
import MessageBubble from './MessageBubble.jsx'
import UploadButton from './UploadButton.jsx'

const STATUS_STYLES = {
  ready: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  processing: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20',
  failed: 'bg-red-500/10 text-red-600 dark:text-red-400',
}

export default function ChatWindow({
  chatId,
  chatTitle,
  messages,
  documents = [],
  onSend,
  sending,
  onCitationClick,
  onUploaded,
  onSelectDocument,
}) {
  const [input, setInput] = useState('')
  const [showDocsMenu, setShowDocsMenu] = useState(false)
  const scrollRef = useRef(null)
  const menuRef = useRef(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, sending])

  // Close 3-dots menu on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setShowDocsMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSubmit = (e) => {
    e.preventDefault()
    const trimmed = input.trim()
    if (!trimmed || sending) return
    onSend(trimmed)
    setInput('')
  }

  return (
    <div className="flex h-full flex-1 flex-col bg-surface-sunken relative">
      {/* Active Chat Header */}
      <div className="flex items-center justify-between border-b border-border bg-surface px-6 py-3">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-semibold text-ink truncate max-w-md">
            {chatTitle || 'Chat Session'}
          </h2>
          {documents.length > 0 && (
            <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent">
              {documents.length} PDF{documents.length > 1 ? 's' : ''}
            </span>
          )}
        </div>

        {/* 3-Dots Menu Button */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setShowDocsMenu((prev) => !prev)}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border border-border transition-colors ${
              showDocsMenu
                ? 'bg-surface-raised text-accent border-accent'
                : 'bg-surface text-ink-muted hover:bg-surface-raised hover:text-ink'
            }`}
            title="Chat Documents"
          >
            <FiMoreVertical size={16} />
          </button>

          {/* Available PDFs Popover Menu */}
          {showDocsMenu && (
            <div className="absolute right-0 top-10 z-50 w-72 rounded-xl border border-border bg-surface p-3 shadow-xl">
              <div className="mb-2 flex items-center justify-between border-b border-border pb-2">
                <span className="text-xs font-semibold text-ink uppercase tracking-wider">
                  Available PDFs ({documents.length})
                </span>
              </div>

              <div className="max-h-60 overflow-y-auto space-y-1">
                {documents.length === 0 ? (
                  <p className="py-3 text-center text-xs text-ink-muted">
                    No PDFs attached to this chat yet.
                  </p>
                ) : (
                  documents.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => {
                        onSelectDocument?.(d.id)
                        setShowDocsMenu(false)
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-surface-raised"
                      title={`Click to view ${d.filename}`}
                    >
                      <FiFileText size={14} className="shrink-0 text-accent" />
                      <span className="flex-1 truncate text-ink font-medium">{d.filename}</span>
                      <span className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-medium ${STATUS_STYLES[d.status] || ''}`}>
                        {d.status}
                      </span>
                    </button>
                  ))
                )}
              </div>

              <div className="mt-2 pt-2 border-t border-border">
                <UploadButton
                  chatId={chatId}
                  onUploaded={(resData) => {
                    onUploaded?.(resData)
                    setShowDocsMenu(false)
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-6 py-6">
        {messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-ink-muted">
            <FiMessageSquare size={32} className="text-accent/60" />
            <p className="max-w-sm text-sm">
              {documents.length === 0
                ? "Upload one or more PDFs to this chat, then ask questions about them."
                : "Ask a question about your attached PDF document(s)."}
            </p>
          </div>
        )}
        {messages.map((m) => (
          <MessageBubble key={m.id} message={m} onCitationClick={onCitationClick} />
        ))}
        {sending && (
          <div className="flex justify-start">
            <div className="flex items-center gap-1.5 rounded-2xl border border-border bg-surface px-4 py-3">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-muted [animation-delay:-0.3s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-muted [animation-delay:-0.15s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-muted" />
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="border-t border-border bg-surface p-4">
        <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-raised px-3 py-2 focus-within:border-accent">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSubmit(e)
              }
            }}
            rows={1}
            placeholder={documents.length > 0 ? "Ask a question about attached PDFs…" : "Upload a PDF or ask a question…"}
            className="max-h-32 flex-1 resize-none bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
          />

          {/* Add PDF button positioned right AFTER textarea and BEFORE submit button */}
          <UploadButton
            chatId={chatId}
            onUploaded={onUploaded}
            compact
            className="flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-xs text-ink transition-colors hover:border-accent hover:text-accent shrink-0"
          />

          <button
            type="submit"
            disabled={!input.trim() || sending}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-white transition-colors hover:bg-accent-hover disabled:opacity-40"
          >
            <FiSend size={14} />
          </button>
        </div>
      </form>
    </div>
  )
}
