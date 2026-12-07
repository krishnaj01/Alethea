import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Sidebar from '../components/Sidebar.jsx'
import ChatWindow from '../components/ChatWindow.jsx'
import PDFViewer from '../components/PDFViewer.jsx'
import ConfirmModal from '../components/ConfirmModal.jsx'
import { api } from '../api/client'

export default function ChatPage() {
  const { chatId } = useParams()
  const navigate = useNavigate()

  const [chats, setChats] = useState([])
  const [documents, setDocuments] = useState([])
  // Which chat `documents` was last loaded from the server for. Until it
  // matches the open chat we don't know which documents exist, so citations
  // must not be marked as deleted yet.
  const [docsLoadedFor, setDocsLoadedFor] = useState(null)
  const [messages, setMessages] = useState([])
  const [sending, setSending] = useState(false)

  const [isUploading, setIsUploading] = useState(false)
  const [uploadingFilename, setUploadingFilename] = useState(null)

  const [viewerDocId, setViewerDocId] = useState(null)
  const [viewerPage, setViewerPage] = useState(null)

  // { type: 'chat' | 'document', item } while a delete confirmation is open
  const [pendingDelete, setPendingDelete] = useState(null)

  const loadChats = useCallback(() => {
    api.get('/chats').then((res) => setChats(res.data)).catch(() => { })
  }, [])

  const loadDocuments = useCallback(() => {
    if (!chatId) {
      setDocuments([])
      return
    }
    api.get('/documents', { params: { chat_id: chatId } })
      .then((res) => {
        setDocuments(res.data)
        setDocsLoadedFor(chatId)
      })
      .catch(() => { })
  }, [chatId])

  // Ids of the documents that still exist in this chat, or null while unknown.
  // Citations pointing at any other id are shown as "deleted".
  const availableDocIds = useMemo(
    () => (docsLoadedFor === chatId ? new Set(documents.map((d) => d.id)) : null),
    [documents, docsLoadedFor, chatId]
  )

  useEffect(() => {
    loadChats()
  }, [loadChats])

  useEffect(() => {
    loadDocuments()
  }, [loadDocuments])

  // Poll while any document in current chat is still processing
  useEffect(() => {
    const hasProcessing = documents.some((d) => d.status === 'processing')
    if (!hasProcessing) return
    const interval = setInterval(loadDocuments, 3000)
    return () => clearInterval(interval)
  }, [documents, loadDocuments])

  // Clear uploadingFilename once processing completes
  useEffect(() => {
    const hasProcessing = documents.some((d) => d.status === 'processing')
    if (!hasProcessing && !isUploading) {
      setUploadingFilename(null)
    }
  }, [documents, isUploading])

  useEffect(() => {
    if (chatId) {
      api.get(`/chats/${chatId}/messages`).then((res) => setMessages(res.data))
    } else {
      setMessages([])
    }
  }, [chatId])

  const handleNewChat = () => {
    setMessages([])
    setDocuments([])
    setViewerDocId(null)
    setIsUploading(false)
    setUploadingFilename(null)
    navigate('/chat')
  }

  const handleSelectChat = (id) => {
    setViewerDocId(null)
    navigate(`/chat/${id}`)
  }

  const handleUploadStart = (filename) => {
    setIsUploading(true)
    setUploadingFilename(filename)
  }

  const handleUploadError = () => {
    setIsUploading(false)
    setUploadingFilename(null)
  }

  const handleUploaded = (uploadData) => {
    const docId = uploadData?.document_id
    const targetChatId = uploadData?.chat_id
    const filename = uploadingFilename || 'PDF document'

    // Optimistically insert document in 'processing' state synchronously BEFORE flipping isUploading
    // This prevents any transient unmount/flicker between upload end and ingestion detection
    if (docId) {
      setDocuments((prev) => [
        ...prev.filter((d) => d.id !== docId),
        {
          id: docId,
          chat_id: targetChatId || chatId,
          filename: filename,
          status: uploadData?.status || 'processing',
        },
      ])
    }

    setIsUploading(false)
    loadChats()

    if (targetChatId && targetChatId !== chatId) {
      navigate(`/chat/${targetChatId}`)
    } else {
      loadDocuments()
    }
  }

  const handleSend = async (question) => {
    const optimisticUserMessage = { id: `tmp-${Date.now()}`, role: 'user', content: question, citations: [] }
    setMessages((prev) => [...prev, optimisticUserMessage])
    setSending(true)

    try {
      const res = await api.post('/chat', { question, chat_id: chatId || null })
      setMessages((prev) => [
        ...prev,
        { id: `${res.data.chat_id}-a-${Date.now()}`, role: 'assistant', content: res.data.answer, citations: res.data.citations },
      ])
      if (!chatId) {
        navigate(`/chat/${res.data.chat_id}`, { replace: true })
      }
      loadChats()
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { id: `err-${Date.now()}`, role: 'assistant', content: 'Something went wrong answering that. Please try again.', citations: [] },
      ])
    } finally {
      setSending(false)
    }
  }

  const handleRenameChat = async (targetChatId, newTitle) => {
    // Optimistically update local state so UI reflects change immediately
    setChats((prev) =>
      prev.map((c) => (c.id === targetChatId ? { ...c, title: newTitle } : c))
    )
    try {
      await api.patch(`/chats/${targetChatId}`, { title: newTitle })
      loadChats()
    } catch (err) {
      console.error('Failed to rename chat', err)
      loadChats()
    }
  }

  // Opening the confirm dialog; the actual delete runs from its Delete button
  // (see deleteDialog below), so errors show inside the dialog for a retry.
  const handleDeleteChat = (chat) => setPendingDelete({ type: 'chat', item: chat })
  const handleDeleteDocument = (doc) => setPendingDelete({ type: 'document', item: doc })
  const closeDeleteDialog = useCallback(() => setPendingDelete(null), [])

  const deleteChat = async (chat) => {
    await api.delete(`/chats/${chat.id}`) // throws -> dialog shows the error
    setChats((prev) => prev.filter((c) => c.id !== chat.id))
    if (chat.id === chatId) handleNewChat()
    loadChats()
  }

  const deleteDocument = async (doc) => {
    await api.delete(`/documents/${doc.id}`)
    setDocuments((prev) => prev.filter((d) => d.id !== doc.id))
    if (viewerDocId === doc.id) setViewerDocId(null)
    loadDocuments()
  }

  const deleteDialog =
    pendingDelete?.type === 'chat'
      ? {
          title: 'Delete chat?',
          message: (
            <>
              <span className="font-medium text-ink">“{pendingDelete.item.title || 'New chat'}”</span>, its
              messages and its uploaded PDFs will be permanently deleted.
            </>
          ),
          confirmLabel: 'Delete chat',
          onConfirm: () => deleteChat(pendingDelete.item),
        }
      : pendingDelete?.type === 'document'
        ? {
            title: 'Delete document?',
            message: (
              <>
                <span className="font-medium text-ink">{pendingDelete.item.filename}</span> will be permanently
                deleted and no longer used for answers. Citations to it in earlier answers will show as deleted.
              </>
            ),
            confirmLabel: 'Delete document',
            onConfirm: () => deleteDocument(pendingDelete.item),
          }
        : null

  const handleCitationClick = (documentId, page) => {
    if (!documentId) return
    setViewerDocId(documentId)
    setViewerPage(page)
  }

  const handleSelectDocument = (docId) => {
    setViewerDocId(docId)
    setViewerPage(1)
  }

  const activeChat = chats.find((c) => c.id === chatId)
  const activeViewerDoc = documents.find((d) => d.id === viewerDocId)

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-surface-sunken">
      <Sidebar
        chats={chats}
        activeChatId={chatId}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onRenameChat={handleRenameChat}
        onDeleteChat={handleDeleteChat}
      />

      <ChatWindow
        chatId={chatId}
        chatTitle={activeChat?.title}
        messages={messages}
        documents={documents}
        onSend={handleSend}
        sending={sending}
        isUploading={isUploading}
        uploadingFilename={uploadingFilename}
        onUploadStart={handleUploadStart}
        onUploadError={handleUploadError}
        onUploaded={handleUploaded}
        onCitationClick={handleCitationClick}
        onSelectDocument={handleSelectDocument}
        onDeleteDocument={handleDeleteDocument}
        availableDocIds={availableDocIds}
      />

      {viewerDocId && (
        <PDFViewer
          documentId={viewerDocId}
          filename={activeViewerDoc?.filename}
          targetPage={viewerPage}
          onClose={() => setViewerDocId(null)}
        />
      )}

      <ConfirmModal
        open={Boolean(deleteDialog)}
        title={deleteDialog?.title}
        message={deleteDialog?.message}
        confirmLabel={deleteDialog?.confirmLabel}
        onConfirm={deleteDialog?.onConfirm}
        onClose={closeDeleteDialog}
      />
    </div>
  )
}
