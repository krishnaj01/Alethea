import { FiFileText, FiPlus, FiLogOut } from 'react-icons/fi'
import { useAuth } from '../context/AuthContext.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import UploadButton from './UploadButton.jsx'

const STATUS_STYLES = {
  ready: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  processing: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  failed: 'bg-red-500/10 text-red-600 dark:text-red-400',
}

export default function Sidebar({
  chats,
  activeChatId,
  onNewChat,
  onSelectChat,
  documents,
  selectedDocumentId,
  onSelectDocument,
  onUploaded,
}) {
  const { user, logout } = useAuth()

  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-r border-border bg-surface">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <span className="text-sm font-semibold text-ink">Enterprise RAG</span>
        <ThemeToggle />
      </div>

      <div className="p-3">
        <button
          onClick={onNewChat}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
        >
          <FiPlus size={16} /> New chat
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3">
        <p className="mb-1.5 px-1 text-xs font-medium uppercase tracking-wide text-ink-muted">Chats</p>
        <div className="flex flex-col gap-0.5">
          {chats.length === 0 && (
            <p className="px-1 py-2 text-xs text-ink-muted">No chats yet</p>
          )}
          {chats.map((c) => (
            <button
              key={c.id}
              onClick={() => onSelectChat(c.id)}
              className={`truncate rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                c.id === activeChatId
                  ? 'bg-surface-raised text-ink font-medium'
                  : 'text-ink-muted hover:bg-surface-raised hover:text-ink'
              }`}
            >
              {c.title || 'New chat'}
            </button>
          ))}
        </div>

        <p className="mb-1.5 mt-5 px-1 text-xs font-medium uppercase tracking-wide text-ink-muted">Documents</p>
        <div className="mb-3">
          <UploadButton onUploaded={onUploaded} />
        </div>
        <div className="flex flex-col gap-0.5">
          {documents.length === 0 && (
            <p className="px-1 py-2 text-xs text-ink-muted">No documents uploaded</p>
          )}
          {documents.map((d) => (
            <button
              key={d.id}
              onClick={() => onSelectDocument(d.id)}
              className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                d.id === selectedDocumentId
                  ? 'bg-surface-raised text-ink font-medium'
                  : 'text-ink-muted hover:bg-surface-raised hover:text-ink'
              }`}
              title={d.filename}
            >
              <FiFileText size={14} className="shrink-0" />
              <span className="flex-1 truncate">{d.filename}</span>
              <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${STATUS_STYLES[d.status] || ''}`}>
                {d.status}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2.5 border-t border-border p-3">
        {user?.picture ? (
          <img src={user.picture} alt="" className="h-8 w-8 rounded-full" referrerPolicy="no-referrer" />
        ) : (
          <div className="h-8 w-8 rounded-full bg-surface-raised" />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-ink">{user?.name || user?.email}</p>
        </div>
        <button
          onClick={logout}
          aria-label="Log out"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-raised hover:text-ink"
        >
          <FiLogOut size={15} />
        </button>
      </div>
    </aside>
  )
}
