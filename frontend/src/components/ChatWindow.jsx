import { useEffect, useRef, useState } from 'react'
import {
  FiSend,
  FiFileText,
  FiMoreVertical,
  FiUploadCloud,
  FiLoader,
  FiLock,
  FiCheckCircle,
  FiTrash2,
} from 'react-icons/fi'
import MessageBubble from './MessageBubble.jsx'
import UploadButton from './UploadButton.jsx'
import AletheaLogo from './AletheaLogo.jsx'
import { assets } from '../assets/assets.js'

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
  isUploading = false,
  uploadingFilename = null,
  onUploadStart,
  onUploadError,
  onCitationClick,
  onUploaded,
  onSelectDocument,
  onDeleteDocument,
  availableDocIds = null,
}) {
  const [input, setInput] = useState('')
  const [showDocsMenu, setShowDocsMenu] = useState(false)
  const scrollRef = useRef(null)
  const menuRef = useRef(null)

  const processingDoc = documents.find((d) => d.status === 'processing')
  const hasProcessingDoc = Boolean(processingDoc)
  const isProcessing = isUploading || hasProcessingDoc

  let currentStage = 0
  if (isUploading) {
    currentStage = 1
  } else if (hasProcessingDoc) {
    currentStage = 2
  }

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, sending, isProcessing])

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
    if (!trimmed || sending || isProcessing) return
    onSend(trimmed)
    setInput('')
  }

  return (
    <div className="flex h-full flex-1 flex-col bg-surface-sunken relative">
      {/* Active Chat Header */}
      <div className="flex items-center justify-between border-b border-border bg-surface/80 backdrop-blur-sm px-6 py-3">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-semibold text-ink truncate max-w-md">
            {chatTitle || 'New Conversation'}
          </h2>
          {documents.length > 0 && (
            <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent">
              {documents.length} PDF{documents.length > 1 ? 's' : ''}
            </span>
          )}
          {isProcessing && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 text-xs font-medium text-amber-600 dark:text-amber-400 animate-pulse">
              <FiLoader size={12} className="animate-spin" /> Processing PDF...
            </span>
          )}
        </div>

        {/* 3-Dots Menu Button */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setShowDocsMenu((prev) => !prev)}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-all ${showDocsMenu
              ? 'bg-accent-soft text-accent border-accent/30'
              : 'bg-surface border-border text-ink-muted hover:bg-surface-raised hover:text-ink'
              }`}
            title="Chat Documents"
          >
            <FiMoreVertical size={16} />
          </button>

          {/* Available PDFs Popover Menu */}
          {showDocsMenu && (
            <div className="absolute right-0 top-10 z-50 w-72 rounded-2xl border border-border bg-surface p-3 shadow-lg animate-fade-in">
              <div className="mb-2 flex items-center justify-between border-b border-border pb-2">
                <span className="text-[11px] font-semibold text-ink uppercase tracking-wider">
                  Documents ({documents.length})
                </span>
              </div>

              <div className="max-h-60 overflow-y-auto space-y-1">
                {documents.length === 0 ? (
                  <p className="py-3 text-center text-xs text-ink-muted">
                    No PDFs attached yet.
                  </p>
                ) : (
                  documents.map((d) => (
                    <div
                      key={d.id}
                      className="group flex w-full items-center gap-1 rounded-xl text-xs transition-all hover:bg-surface-raised"
                    >
                      <button
                        onClick={() => {
                          onSelectDocument?.(d.id)
                          setShowDocsMenu(false)
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2 py-2 pl-3 text-left"
                        title={`Click to view ${d.filename}`}
                      >
                        <FiFileText size={14} className="shrink-0 text-accent" />
                        <span className="flex-1 truncate text-ink font-medium">{d.filename}</span>
                        <span
                          className={`shrink-0 flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-semibold ${STATUS_STYLES[d.status] || ''
                            }`}
                        >
                          {d.status === 'processing' && (
                            <FiLoader size={10} className="animate-spin" />
                          )}
                          {d.status}
                        </span>
                      </button>
                      <button
                        onClick={() => {
                          setShowDocsMenu(false)
                          onDeleteDocument?.(d)
                        }}
                        className="mr-1 shrink-0 rounded-lg p-1.5 text-ink-muted opacity-0 transition-opacity hover:text-red-500 focus:opacity-100 group-hover:opacity-100"
                        title={`Delete ${d.filename}`}
                        aria-label={`Delete ${d.filename}`}
                      >
                        <FiTrash2 size={13} />
                      </button>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-2 pt-2 border-t border-border">
                <UploadButton
                  chatId={chatId}
                  onUploadStart={onUploadStart}
                  onUploadError={onUploadError}
                  disabled={isProcessing}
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

      {/* Messages area */}
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-6 py-6">
        {messages.length === 0 && !isProcessing && (
          <div className="flex h-full flex-col items-center justify-center gap-4 text-center animate-fade-in">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-soft">
              <AletheaLogo size={36} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-ink mb-1">
                {assets.chat.emptyStateTitle}
              </h3>
              <p className="max-w-sm text-sm text-ink-muted leading-relaxed">
                {assets.chat.emptyStateDescription}
              </p>
            </div>
          </div>
        )}
        {messages.map((m) => (
          <MessageBubble key={m.id} message={m} onCitationClick={onCitationClick} availableDocIds={availableDocIds} />
        ))}
        {sending && (
          <div className="flex justify-start">
            <div className="flex items-center gap-1.5 rounded-2xl border border-border bg-surface px-4 py-3">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent [animation-delay:-0.3s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent [animation-delay:-0.15s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent" />
            </div>
          </div>
        )}

        {/* PDF Ingestion Progress Card */}
        {isProcessing && (
          <div className="mx-auto my-4 max-w-lg rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 backdrop-blur-sm shadow-sm animate-fade-in">
            <div className="flex items-center justify-between border-b border-amber-500/20 pb-3 mb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500 shrink-0">
                  <FiLoader size={18} className="animate-spin" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-ink transition-colors duration-200">
                    {isUploading
                      ? `Uploading ${uploadingFilename || 'PDF document'}...`
                      : `Processing ${processingDoc?.filename || uploadingFilename || 'PDF document'}...`}
                  </h4>
                  <p className="text-[11px] text-ink-muted">
                    Parsing pages & storing vectors. Chat will unlock automatically when finished.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400 shrink-0">
                <FiLock size={10} /> Locked
              </span>
            </div>

            {/* Stage Progress Pills */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div
                className={`flex items-center gap-2 rounded-xl px-3 py-2 border transition-all duration-300 ${currentStage === 1
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400 font-medium'
                  : currentStage > 1
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-medium'
                    : 'border-border bg-surface/50 text-ink-muted'
                  }`}
              >
                {currentStage === 1 ? (
                  <FiLoader size={13} className="animate-spin text-amber-500 shrink-0" />
                ) : currentStage > 1 ? (
                  <FiCheckCircle size={13} className="text-emerald-500 shrink-0 animate-fade-in" />
                ) : (
                  <div className="h-2 w-2 rounded-full bg-border shrink-0" />
                )}
                <span className="text-[11px] truncate">1. Uploading PDF</span>
              </div>

              <div
                className={`flex items-center gap-2 rounded-xl px-3 py-2 border transition-all duration-300 ${currentStage === 2
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400 font-medium'
                  : 'border-border bg-surface/50 text-ink-muted'
                  }`}
              >
                {currentStage === 2 ? (
                  <FiLoader size={13} className="animate-spin text-amber-500 shrink-0" />
                ) : (
                  <div className="h-2 w-2 rounded-full bg-border shrink-0" />
                )}
                <span className="text-[11px] truncate">2. Chunking & Indexing</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Input area */}
      <form onSubmit={handleSubmit} className="border-t border-border bg-surface p-4">
        {isProcessing && (
          <div className="mb-2 flex items-center justify-center gap-1.5 text-[11px] text-amber-600 dark:text-amber-400 font-medium">
            <FiLock size={12} />
            <span>Querying is locked until PDF processing finishes</span>
          </div>
        )}

        <div
          className={`flex items-center gap-2 rounded-2xl border bg-surface-raised px-4 py-2.5 transition-all ${isProcessing
            ? 'border-amber-500/30 opacity-75'
            : 'border-border focus-within:border-accent/50 focus-within:shadow-glow'
            }`}
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSubmit(e)
              }
            }}
            disabled={isProcessing || sending}
            rows={1}
            placeholder={
              isProcessing
                ? 'Processing PDF... Please wait before asking questions.'
                : documents.length > 0
                  ? assets.chat.placeholderText
                  : assets.chat.placeholderEmpty
            }
            className="max-h-32 flex-1 resize-none bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          />

          {/* Add PDF button */}
          <UploadButton
            chatId={chatId}
            onUploadStart={onUploadStart}
            onUploadError={onUploadError}
            onUploaded={onUploaded}
            disabled={isProcessing || sending}
            compact
            className="flex h-8 items-center gap-1.5 rounded-xl border border-border bg-surface px-2.5 text-xs text-ink-muted transition-all hover:border-accent/30 hover:text-accent shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
          />

          <button
            type="submit"
            disabled={!input.trim() || sending || isProcessing}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent text-white transition-all hover:bg-accent-hover hover:shadow-glow disabled:opacity-30 disabled:hover:shadow-none disabled:cursor-not-allowed active:scale-95"
          >
            <FiSend size={14} />
          </button>
        </div>
      </form>
    </div>
  )
}

