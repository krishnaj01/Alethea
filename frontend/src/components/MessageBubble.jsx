import ReactMarkdown from 'react-markdown'
import { FiFileText } from 'react-icons/fi'

export default function MessageBubble({ message, onCitationClick }) {
  const isUser = message.role === 'user'

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
          isUser
            ? 'bg-accent text-white'
            : 'border border-border bg-surface text-ink'
        }`}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap">{message.content}</p>
        ) : (
          <div className="prose prose-sm max-w-none dark:prose-invert prose-p:my-1.5 prose-ul:my-1.5">
            <ReactMarkdown>{message.content}</ReactMarkdown>
          </div>
        )}

        {!isUser && message.citations?.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-border pt-2.5">
            {message.citations.map((c) => (
              <button
                key={c.marker}
                onClick={() => onCitationClick?.(c.document_id, c.page)}
                title={c.snippet}
                className="flex items-center gap-1 rounded-full bg-surface-raised px-2.5 py-1 text-xs text-ink-muted transition-colors hover:bg-accent/10 hover:text-accent"
              >
                <FiFileText size={11} />
                [{c.marker}] {c.filename} · p.{c.page}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
