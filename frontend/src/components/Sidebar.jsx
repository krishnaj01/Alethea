import { useState } from 'react'
import { FiPlus, FiLogOut, FiEdit2, FiCheck, FiX, FiMessageSquare } from 'react-icons/fi'
import { useAuth } from '../context/AuthContext.jsx'
import ThemeToggle from './ThemeToggle.jsx'

export default function Sidebar({
  chats,
  activeChatId,
  onNewChat,
  onSelectChat,
  onRenameChat,
}) {
  const { user, logout } = useAuth()
  const [editingChatId, setEditingChatId] = useState(null)
  const [editTitle, setEditTitle] = useState('')

  const handleStartRename = (e, chat) => {
    e.stopPropagation()
    setEditingChatId(chat.id)
    setEditTitle(chat.title || 'New chat')
  }

  const handleSaveRename = (chatId) => {
    const trimmed = editTitle.trim()
    if (trimmed && onRenameChat) {
      onRenameChat(chatId, trimmed)
    }
    setEditingChatId(null)
  }

  const handleCancelRename = () => {
    setEditingChatId(null)
  }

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
          {chats.map((c) => {
            const isEditing = editingChatId === c.id
            const isActive = c.id === activeChatId

            if (isEditing) {
              return (
                <div
                  key={c.id}
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-1 rounded-lg bg-surface-raised px-2 py-1.5"
                >
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveRename(c.id)
                      if (e.key === 'Escape') handleCancelRename()
                    }}
                    onBlur={() => handleSaveRename(c.id)}
                    autoFocus
                    onFocus={(e) => e.target.select()}
                    className="min-w-0 flex-1 bg-transparent text-sm text-ink focus:outline-none"
                  />
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleSaveRename(c.id)}
                    className="p-1 text-emerald-500 hover:text-emerald-400"
                    title="Save"
                  >
                    <FiCheck size={14} />
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={handleCancelRename}
                    className="p-1 text-ink-muted hover:text-ink"
                    title="Cancel"
                  >
                    <FiX size={14} />
                  </button>
                </div>
              )
            }

            return (
              <div
                key={c.id}
                onClick={() => onSelectChat(c.id)}
                className={`group flex items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-surface-raised text-ink font-medium'
                    : 'text-ink-muted hover:bg-surface-raised hover:text-ink'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <FiMessageSquare size={14} className="shrink-0 text-ink-muted" />
                  <span className="truncate">{c.title || 'New chat'}</span>
                </div>
                <button
                  onClick={(e) => handleStartRename(e, c)}
                  className="opacity-0 group-hover:opacity-100 p-1 text-ink-muted hover:text-ink transition-opacity"
                  title="Rename chat"
                >
                  <FiEdit2 size={13} />
                </button>
              </div>
            )
          })}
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
