import { useState } from 'react'
import { FiCopy, FiCheck } from 'react-icons/fi'

export default function CodeBlock({ inline, className, children, ...props }) {
  const [copied, setCopied] = useState(false)
  const match = /language-(\w+)/.exec(className || '')
  const language = match ? match[1] : ''
  const codeString = String(children).replace(/\n$/, '')

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeString)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy code', err)
    }
  }

  if (inline) {
    return (
      <code
        className="rounded-md bg-surface-raised px-1.5 py-0.5 font-mono text-[13px] font-medium text-accent border border-border"
        {...props}
      >
        {children}
      </code>
    )
  }

  return (
    <div className="group relative my-3 overflow-hidden rounded-xl border border-border bg-surface-raised font-mono text-xs shadow-sm">
      {/* Code Block Header */}
      <div className="flex items-center justify-between border-b border-border bg-surface/60 px-3.5 py-1.5 text-ink-muted">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
          {language || 'code'}
        </span>
        <button
          onClick={handleCopy}
          type="button"
          aria-label="Copy code"
          className="flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors hover:bg-surface hover:text-ink"
        >
          {copied ? (
            <>
              <FiCheck size={12} className="text-emerald-500" />
              <span className="text-emerald-500">Copied!</span>
            </>
          ) : (
            <>
              <FiCopy size={12} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Code Content */}
      <pre className="overflow-x-auto p-3.5 text-ink leading-relaxed font-mono">
        <code className={className} {...props}>
          {children}
        </code>
      </pre>
    </div>
  )
}
