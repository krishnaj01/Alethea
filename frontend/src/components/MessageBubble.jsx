import ReactMarkdown from 'react-markdown'
import { FiFileText } from 'react-icons/fi'

export default function MessageBubble({ message, onCitationClick }) {
  const isUser = message.role === 'user'

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
          isUser
            ? 'bg-accent text-white shadow-sm'
            : 'border border-border bg-surface text-ink shadow-card'
        }`}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap">{message.content}</p>
        ) : (
          <div className="prose prose-sm max-w-none dark:prose-invert prose-p:my-1.5 prose-ul:my-1.5 prose-headings:font-bold prose-a:text-accent">
            <ReactMarkdown>{message.content}</ReactMarkdown>
          </div>
        )}

        {!isUser && message.citations?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border pt-3">
            {message.citations.map((c) => (
              <button
                key={c.marker}
                onClick={() => onCitationClick?.(c.document_id, c.page)}
                title={c.snippet}
                className="flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent transition-all hover:bg-accent hover:text-white"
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
