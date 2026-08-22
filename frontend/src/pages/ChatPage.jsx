import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Sidebar from '../components/Sidebar.jsx'
import ChatWindow from '../components/ChatWindow.jsx'
import PDFViewer from '../components/PDFViewer.jsx'
import { api } from '../api/client'

export default function ChatPage() {
  const { chatId } = useParams()
  const navigate = useNavigate()

  const [chats, setChats] = useState([])
  const [documents, setDocuments] = useState([])
  const [messages, setMessages] = useState([])
  const [sending, setSending] = useState(false)

  const [viewerDocId, setViewerDocId] = useState(null)
  const [viewerPage, setViewerPage] = useState(null)

  const loadChats = useCallback(() => {
    api.get('/chats').then((res) => setChats(res.data)).catch(() => {})
  }, [])

  const loadDocuments = useCallback(() => {
    api.get('/documents').then((res) => setDocuments(res.data)).catch(() => {})
  }, [])

  useEffect(() => {
    loadChats()
    loadDocuments()
  }, [loadChats, loadDocuments])

  // Poll while any document is still processing, so status badges update
  // without the user needing to refresh.
  useEffect(() => {
    const hasProcessing = documents.some((d) => d.status === 'processing')
    if (!hasProcessing) return
    const interval = setInterval(loadDocuments, 3000)
    return () => clearInterval(interval)
  }, [documents, loadDocuments])

  useEffect(() => {
    if (chatId) {
      api.get(`/chats/${chatId}/messages`).then((res) => setMessages(res.data))
    } else {
      setMessages([])
    }
  }, [chatId])

  const handleNewChat = () => {
    setMessages([])
    navigate('/')
  }

  const handleSelectChat = (id) => navigate(`/chat/${id}`)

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

  const handleCitationClick = (documentId, page) => {
    if (!documentId) return
    setViewerDocId(documentId)
    setViewerPage(page)
  }

  const handleSelectDocument = (docId) => {
    setViewerDocId(docId)
    setViewerPage(1)
  }

  const activeViewerDoc = documents.find((d) => d.id === viewerDocId)

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-surface-sunken">
      <Sidebar
        chats={chats}
        activeChatId={chatId}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        documents={documents}
        selectedDocumentId={viewerDocId}
        onSelectDocument={handleSelectDocument}
        onUploaded={loadDocuments}
      />

      <ChatWindow
        messages={messages}
        onSend={handleSend}
        sending={sending}
        onCitationClick={handleCitationClick}
      />

      {viewerDocId && (
        <PDFViewer
          documentId={viewerDocId}
          filename={activeViewerDoc?.filename}
          targetPage={viewerPage}
          onClose={() => setViewerDocId(null)}
        />
      )}
    </div>
  )
}
