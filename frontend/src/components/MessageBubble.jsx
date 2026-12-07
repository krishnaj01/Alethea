import { useMemo } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import remarkGfm from 'remark-gfm'
import { FiFileText, FiSlash } from 'react-icons/fi'
import CodeBlock from './CodeBlock.jsx'

function preprocessLatex(content) {
  if (!content) return ''
  // Normalize \[ ... \] to $$\n...\n$$
  let text = content.replace(/\\\[([\s\S]*?)\\\]/g, (_m, eq) => `\n$$\n${eq.trim()}\n$$\n`)
  // Normalize \( ... \) to $...$
  text = text.replace(/\\\(([\s\S]*?)\\\)/g, (_m, eq) => `$${eq.trim()}$`)
  // Normalize inline $$...$$ on single lines to block with newlines if separated
  text = text.replace(/(^|[^\$])\$\$([^\$]+?)\$\$([^\$]|$)/g, (_m, prefix, eq, suffix) => {
    return `${prefix}\n$$\n${eq.trim()}\n$$\n${suffix}`
  })
  return text
}

const assistantMarkdownComponents = {
  pre: ({ children }) => <>{children}</>,
  code: ({ className, children, ...props }) => {
    const isBlock = Boolean(className?.startsWith('language-')) || String(children).includes('\n')
    return (
      <CodeBlock inline={!isBlock} className={className} {...props}>
        {children}
      </CodeBlock>
    )
  },
  table: ({ children, ...props }) => (
    <div className="table-wrapper">
      <table {...props}>{children}</table>
    </div>
  ),
  a: ({ href, children, ...props }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-accent font-medium underline underline-offset-2 transition-colors hover:text-accent-hover"
      {...props}
    >
      {children}
    </a>
  ),
}

export default function MessageBubble({ message, onCitationClick, availableDocIds = null }) {
  const isUser = message.role === 'user'
  const processedContent = useMemo(
    () => (isUser ? '' : preprocessLatex(message.content)),
    [isUser, message.content]
  )

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
          isUser
            ? 'bg-accent text-white shadow-sm'
            : 'border border-border bg-surface text-ink shadow-card'
        }`}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap">{message.content}</p>
        ) : (
          <div className="markdown-body">
            <ReactMarkdown
              remarkPlugins={[remarkMath, remarkGfm]}
              rehypePlugins={[rehypeKatex]}
              components={assistantMarkdownComponents}
            >
              {processedContent}
            </ReactMarkdown>
          </div>
        )}

        {!isUser && message.citations?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border pt-3">
            {message.citations.map((c) => {
              // availableDocIds is null until the chat's documents have loaded
              const isDeleted = Boolean(availableDocIds && c.document_id && !availableDocIds.has(c.document_id))

              if (isDeleted) {
                return (
                  <button
                    key={c.marker}
                    type="button"
                    disabled
                    title={`This document was deleted.\n\n${c.snippet || ''}`}
                    className="flex cursor-not-allowed items-center gap-1 rounded-full border border-dashed border-border px-2.5 py-1 text-xs font-medium text-ink-muted"
                  >
                    <FiSlash size={11} />
                    [{c.marker}] <span className="line-through">{c.filename}</span> · document deleted
                  </button>
                )
              }

              return (
                <button
                  key={c.marker}
                  onClick={() => onCitationClick?.(c.document_id, c.page)}
                  title={c.snippet}
                  className="flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent transition-all hover:bg-accent hover:text-white"
                >
                  <FiFileText size={11} />
                  [{c.marker}] {c.filename} · p.{c.page}
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
