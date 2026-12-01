import { useState, useRef, useEffect } from 'react'
import {
  Send,
  Zap,
} from 'lucide-react'

interface ChatInputProps {
  onSend: (message: string) => void
  disabled?: boolean
  quickActions?: Array<{ label: string; prompt: string }>
}

const ChatInput = ({ onSend, disabled, quickActions = [] }: ChatInputProps) => {
  const [input, setInput] = useState('')
  const [quickOpen, setQuickOpen] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`
    }
  }, [input])

  const handleSubmit = () => {
    const trimmed = input.trim()
    if (!trimmed || disabled) return
    onSend(trimmed)
    setInput('')
    setQuickOpen(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const handleQuickSelect = (prompt: string) => {
    setInput(prompt)
    setQuickOpen(false)
    textareaRef.current?.focus()
  }

  return (
    <div className="chat-composer">
      <div className="chat-composer-inner">
        <div className="chat-composer-card">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Digite sua mensagem..."
          disabled={disabled}
          rows={1}
          className="chat-composer-textarea"
        />

        <div className="chat-composer-toolbar">
          <div className="chat-composer-tools">
            <div className="chat-composer-quick-wrap">
              <button
                type="button"
                className="chat-composer-quick-btn"
                onClick={() => setQuickOpen((v) => !v)}
                disabled={disabled}
                aria-expanded={quickOpen}
              >
                <Zap size={16} />
                Ações rápidas
              </button>
              {quickOpen && quickActions.length > 0 ? (
                <div className="chat-composer-quick-menu" role="menu">
                  {quickActions.map((action) => (
                    <button
                      key={action.label}
                      type="button"
                      role="menuitem"
                      className="chat-composer-quick-item"
                      onClick={() => handleQuickSelect(action.prompt)}
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <div className="chat-composer-actions">
            <button
              type="button"
              className="chat-composer-send-btn"
              onClick={handleSubmit}
              disabled={disabled || !input.trim()}
              aria-label="Enviar mensagem"
            >
              <Send size={18} />
            </button>
          </div>
        </div>
        </div>

        <p className="chat-composer-disclaimer">
          O Assistente TEKTRA pode cometer erros. Confirme informações críticas.
        </p>
      </div>
    </div>
  )
}

export default ChatInput
