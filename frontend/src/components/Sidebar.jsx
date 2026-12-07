import { useState } from 'react'
import { FiPlus, FiLogOut, FiEdit2, FiCheck, FiX, FiMessageSquare, FiTrash2 } from 'react-icons/fi'
import { useAuth } from '../context/AuthContext.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import AletheaLogo from './AletheaLogo.jsx'
import { assets } from '../assets/assets.js'

export default function Sidebar({
  chats,
  activeChatId,
  onNewChat,
  onSelectChat,
  onRenameChat,
  onDeleteChat,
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
    <aside className="flex h-full w-[280px] shrink-0 flex-col border-r border-border bg-surface">
      {/* Brand header */}
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div className="flex items-center gap-2.5">
          <AletheaLogo size={26} />
          <span className="text-sm font-bold tracking-tight text-ink">{assets.brand.name}</span>
        </div>
        <ThemeToggle />
      </div>

      {/* New chat button */}
      <div className="p-3">
        <button
          onClick={onNewChat}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-3 py-2.5 text-sm font-semibold text-white transition-all hover:bg-accent-hover hover:shadow-glow active:scale-[0.98]"
        >
          <FiPlus size={16} />
          {assets.chat.newChatText}
        </button>
      </div>

      {/* Chat list */}
      <div className="flex-1 overflow-y-auto px-3">
        <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
          Conversations
        </p>
        <div className="flex flex-col gap-0.5">
          {chats.length === 0 && (
            <p className="px-2 py-3 text-xs text-ink-muted">{assets.chat.noChatsText}</p>
          )}
          {chats.map((c) => {
            const isEditing = editingChatId === c.id
            const isActive = c.id === activeChatId

            if (isEditing) {
              return (
                <div
                  key={c.id}
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-1 rounded-xl bg-surface-raised px-3 py-2"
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
                className={`group flex items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm cursor-pointer transition-all ${
                  isActive
                    ? 'bg-accent-soft text-accent font-semibold'
                    : 'text-ink-muted hover:bg-surface-raised hover:text-ink'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <FiMessageSquare size={14} className={`shrink-0 ${isActive ? 'text-accent' : 'text-ink-muted'}`} />
                  <span className="truncate">{c.title || 'New chat'}</span>
                </div>
                <div className="flex shrink-0 items-center opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                  <button
                    onClick={(e) => handleStartRename(e, c)}
                    className="p-1 text-ink-muted hover:text-ink"
                    title="Rename chat"
                    aria-label="Rename chat"
                  >
                    <FiEdit2 size={13} />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      onDeleteChat?.(c)
                    }}
                    className="p-1 text-ink-muted hover:text-red-500"
                    title="Delete chat"
                    aria-label="Delete chat"
                  >
                    <FiTrash2 size={13} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* User section */}
      <div className="flex items-center gap-3 border-t border-border p-4">
        {user?.picture ? (
          <img src={user.picture} alt="" className="h-8 w-8 rounded-full ring-2 ring-border" referrerPolicy="no-referrer" />
        ) : (
          <div className="h-8 w-8 rounded-full bg-accent-soft flex items-center justify-center text-accent text-xs font-bold">
            {(user?.name || user?.email || '?')[0].toUpperCase()}
          </div>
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
