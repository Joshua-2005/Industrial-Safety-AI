import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, Upload, MessageSquare, Bot, User, FileText, X, Loader } from 'lucide-react'
import api from '../lib/api'
import toast from 'react-hot-toast'

const QUICK_PROMPTS = [
  'What PPE is required in chemical zones?',
  'Explain the hot work permit procedure',
  'What are OSHA confined space requirements?',
  'How do I respond to a gas leak?',
  'What is the emergency evacuation plan?',
  'How to conduct a risk assessment?',
]

function MarkdownText({ text }) {
  // Simple markdown-like formatting
  const formatted = text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/^- (.+)$/gm, '• $1')
    .replace(/\n/g, '<br/>')
  return <span dangerouslySetInnerHTML={{ __html: formatted }} />
}

export default function AIAssistant() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Hello! I'm your **Industrial Safety AI Assistant**. I can help you with:

- 🔥 Emergency response procedures
- 🦺 PPE requirements and standards  
- 📋 Permit-to-work systems
- ⚠️ Risk assessment guidance
- 📊 Incident investigation
- 🏭 OSHA/ISO 45001 compliance

You can also upload safety manuals (PDF) for document-specific answers. How can I assist you today?`,
      citations: [],
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [sessionId] = useState(() => `session_${Date.now()}`)
  const [uploadedFiles, setUploadedFiles] = useState([])
  const messagesEndRef = useRef(null)
  const fileInputRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async (text = input) => {
    if (!text.trim() || loading) return
    const userMsg = { role: 'user', content: text, citations: [] }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const res = await api.post('/chat', { message: text, session_id: sessionId })
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: res.data.response,
        citations: res.data.citations || [],
      }])
    } catch {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        citations: [],
      }])
      toast.error('Failed to get response')
    } finally {
      setLoading(false)
    }
  }

  const handleUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.name.endsWith('.pdf')) { toast.error('Only PDF files are supported'); return }
    setUploading(true)
    const form = new FormData()
    form.append('file', file)
    try {
      const res = await api.post('/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } })
      setUploadedFiles(prev => [...prev, file.name])
      toast.success(`Indexed: ${file.name}`)
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `✅ **Document indexed:** ${file.name}\n\n${res.data.message}\n\nYou can now ask me questions about this document!`,
        citations: [],
      }])
    } catch {
      toast.error('Failed to upload PDF')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-120px)] space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">AI Safety Assistant</h1>
          <p className="text-sm text-slate-500 mt-0.5">Powered by LangChain + Gemini RAG</p>
        </div>
        <div className="flex items-center gap-3">
          {uploadedFiles.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-blue-400">
              <FileText size={13} />
              <span>{uploadedFiles.length} document(s) indexed</span>
            </div>
          )}
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="btn-ghost text-xs"
          >
            {uploading ? <Loader size={13} className="animate-spin" /> : <Upload size={13} />}
            {uploading ? 'Indexing...' : 'Upload PDF'}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={handleUpload}
          />
        </div>
      </div>

      {/* Chat Container */}
      <div className="flex-1 glass-card overflow-hidden flex flex-col">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <AnimatePresence initial={false}>
            {messages.map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center shrink-0 mt-1">
                    <Bot size={14} className="text-white" />
                  </div>
                )}
                <div>
                  <div className={`chat-message ${msg.role}`}>
                    <MarkdownText text={msg.content} />
                  </div>
                  {msg.citations?.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {msg.citations.map((c, j) => (
                        <span key={j} className="text-xs px-2 py-0.5 rounded bg-blue-950/40 border border-blue-800/20 text-blue-400">
                          📄 {c}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                {msg.role === 'user' && (
                  <div className="w-7 h-7 rounded-lg bg-slate-700 flex items-center justify-center shrink-0 mt-1">
                    <User size={14} className="text-slate-300" />
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>

          {loading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex gap-3 items-start"
            >
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center shrink-0">
                <Bot size={14} className="text-white" />
              </div>
              <div className="chat-message assistant flex items-center gap-2">
                <div className="flex gap-1">
                  {[0, 1, 2].map(i => (
                    <div key={i} className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                </div>
                <span className="text-xs text-slate-500">Thinking...</span>
              </div>
            </motion.div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Prompts */}
        <div className="px-4 pb-2">
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {QUICK_PROMPTS.map((prompt, i) => (
              <button
                key={i}
                onClick={() => sendMessage(prompt)}
                className="shrink-0 text-xs px-3 py-1.5 rounded-full bg-slate-800 border border-white/5 text-slate-400 hover:text-white hover:border-blue-500/30 transition-all"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {/* Input */}
        <div className="p-4 border-t border-white/5">
          <div className="flex gap-3">
            <input
              type="text"
              className="form-input flex-1"
              placeholder="Ask about safety procedures, regulations, incidents..."
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
              disabled={loading}
            />
            <button
              onClick={() => sendMessage()}
              disabled={loading || !input.trim()}
              className="btn-primary px-4"
            >
              <Send size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
