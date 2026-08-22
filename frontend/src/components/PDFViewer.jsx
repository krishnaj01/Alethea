import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Document, Page, pdfjs } from 'react-pdf'
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { FiX, FiZoomIn, FiZoomOut } from 'react-icons/fi'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'
import { api } from '../api/client'

// Import the worker from the exact pdfjs-dist copy react-pdf itself
// depends on (not a CDN guess) so the worker and main-thread versions can
// never drift apart -- that mismatch is the #1 cause of "invalid PDF" /
// "could not render" errors with react-pdf.
pdfjs.GlobalWorkerOptions.workerSrc = workerSrc

export default function PDFViewer({ documentId, filename, targetPage, onClose }) {
  const [fileData, setFileData] = useState(null)
  const [numPages, setNumPages] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [scale, setScale] = useState(1.15)
  const [error, setError] = useState('')

  const scrollContainerRef = useRef(null)
  const pageRefs = useRef({}) // { [pageNumber]: HTMLDivElement }

  // --- Load the PDF bytes ---
  // The backend proxies the file straight through from Backblaze B2 (see
  // GET /documents/{id}/file), so this is one authenticated request through
  // our normal axios client -- no presigned URLs, no bucket CORS config,
  // no separate auth mechanism for pdf.js to get right. The whole file
  // arrives in one shot, which is also what lets pdf.js render every page
  // immediately instead of fetching page-by-page.
  useEffect(() => {
    if (!documentId) return
    setError('')
    setFileData(null)
    setNumPages(null)
    setCurrentPage(1)
    pageRefs.current = {}

    let cancelled = false
    api.get(`/documents/${documentId}/file`, { responseType: 'arraybuffer' })
      .then((res) => {
        if (cancelled) return
        setFileData(new Uint8Array(res.data))
      })
      .catch(() => {
        if (!cancelled) setError('Could not load this document.')
      })

    return () => { cancelled = true }
  }, [documentId])

  // react-pdf re-fetches/reparses if `file` isn't referentially stable
  const fileProp = useMemo(() => (fileData ? { data: fileData } : null), [fileData])

  const handleLoadSuccess = useCallback(({ numPages }) => {
    setNumPages(numPages)
  }, [])

  // --- Track which page is in view while scrolling (footer indicator,
  // not an overlay on top of the page itself) ---
  useEffect(() => {
    if (!numPages || !scrollContainerRef.current) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)
        if (visible[0]) {
          const page = Number(visible[0].target.dataset.pageNumber)
          if (page) setCurrentPage(page)
        }
      },
      { root: scrollContainerRef.current, threshold: [0.25, 0.5, 0.75] }
    )

    Object.values(pageRefs.current).forEach((el) => el && observer.observe(el))
    return () => observer.disconnect()
  }, [numPages])

  // --- Jump to a cited page ---
  useEffect(() => {
    if (!targetPage || !numPages) return
    const el = pageRefs.current[targetPage]
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      setCurrentPage(targetPage)
    }
  }, [targetPage, numPages])

  if (!documentId) return null

  return (
    <div className="flex h-full w-[42%] min-w-[360px] flex-col border-l border-border bg-surface">
      <div className="flex items-center justify-between border-b border-border px-3 py-2.5">
        <p className="truncate text-sm font-medium text-ink" title={filename}>{filename}</p>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setScale((s) => Math.max(0.6, s - 0.15))}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-raised hover:text-ink"
          >
            <FiZoomOut size={14} />
          </button>
          <button
            onClick={() => setScale((s) => Math.min(2.2, s + 0.15))}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-raised hover:text-ink"
          >
            <FiZoomIn size={14} />
          </button>
          <button
            onClick={onClose}
            className="ml-1 flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-raised hover:text-ink"
          >
            <FiX size={16} />
          </button>
        </div>
      </div>

      <div ref={scrollContainerRef} className="flex-1 overflow-auto bg-surface-sunken">
        {error && <p className="p-4 text-center text-sm text-red-500">{error}</p>}

        {fileProp && !error && (
          <Document
            file={fileProp}
            onLoadSuccess={handleLoadSuccess}
            onLoadError={() => setError('Could not render this PDF.')}
            loading={<p className="p-4 text-center text-sm text-ink-muted">Loading PDF…</p>}
            className="flex flex-col items-center gap-3 py-4"
          >
            {/* All pages rendered up front and scrolled through -- no
                prev/next pagination. Each Page renders its own real text
                layer on top of the canvas, so text stays selectable; this
                isn't a page-to-image conversion, it's the standard way a
                browser-native PDF viewer works. */}
            {Array.from({ length: numPages || 0 }, (_, i) => i + 1).map((pageNumber) => (
              <div
                key={pageNumber}
                data-page-number={pageNumber}
                ref={(el) => { pageRefs.current[pageNumber] = el }}
              >
                <Page
                  pageNumber={pageNumber}
                  scale={scale}
                  className="shadow-sm"
                  renderAnnotationLayer
                  renderTextLayer
                />
              </div>
            ))}
          </Document>
        )}
      </div>

      {numPages && (
        <div className="border-t border-border px-3 py-1.5 text-center text-xs text-ink-muted">
          Page {currentPage} of {numPages}
        </div>
      )}
    </div>
  )
}
