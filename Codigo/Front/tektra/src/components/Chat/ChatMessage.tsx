import { motion } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import { CheckCheck, Sparkles } from 'lucide-react'

interface ChatMessageProps {
  role: 'user' | 'assistant'
  content: string
  createdAt?: string
}

function formatTime(iso?: string) {
  if (!iso) {
    const now = new Date()
    return now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  }
  return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

const ChatMessage = ({ role, content, createdAt }: ChatMessageProps) => {
  const isUser = role === 'user'
  const time = formatTime(createdAt)

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className={`chat-message-row ${isUser ? 'chat-message-row--user' : 'chat-message-row--assistant'}`}
    >
      {!isUser ? (
        <div className="chat-message-assistant-icon" aria-hidden>
          <Sparkles size={16} />
        </div>
      ) : null}

      <div className={`chat-message-bubble ${isUser ? 'chat-message-bubble--user' : 'chat-message-bubble--assistant'}`}>
        <div className="chat-message-content">
          <ReactMarkdown>{content}</ReactMarkdown>
        </div>
        <div className={`chat-message-meta ${isUser ? 'chat-message-meta--user' : ''}`}>
          <span>{time}</span>
          {isUser ? (
            <CheckCheck size={14} className="chat-message-check" aria-label="Enviado" />
          ) : null}
        </div>
      </div>
    </motion.div>
  )
}

export default ChatMessage
