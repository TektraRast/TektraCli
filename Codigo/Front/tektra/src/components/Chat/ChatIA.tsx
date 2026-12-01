import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import {
  Box,
  FileText,
  RotateCcw,
  Search,
  Sparkles,
  Wrench,
} from 'lucide-react'
import ChatMessage from './ChatMessage'
import ChatInput from './ChatInput'
import TypingIndicator from './TypingIndicator'
import showAlert from '../ShowAlert/showAlert'
import {
  ensureChatSession,
  fetchAiConfig,
  fetchChatMessages,
  resetChatSession,
  sendChatMessage,
  type ChatMessageResponse,
} from '../../services/chatApi'
import './Chat.css'

type Msg = {
  role: 'user' | 'assistant'
  content: string
  createdAt?: string
}

const QUICK_CARDS = [
  {
    title: 'Consultar rastreador',
    subtitle: 'Verifique status e última movimentação',
    icon: Search,
    prompt: 'Preciso consultar um rastreador. Me ajude a verificar status e última movimentação.',
  },
  {
    title: 'Verificar kit disponível',
    subtitle: 'Consulte kits e compatibilidades',
    icon: Box,
    prompt: 'Quero verificar kits disponíveis e compatibilidades para instalação.',
  },
  {
    title: 'Algum alerta ou ocorrencia?',
    subtitle: 'Verificando alguma casualidade ou aviso no sistema',
    icon: Wrench,
    prompt: 'Preciso de apoio verificando se existe algum alerta ou ocorrência no sistema.',
  },
  {
    title: 'Gerar resumo operacional',
    subtitle: 'Relatório rápido das operações',
    icon: FileText,
    prompt: 'Gere um resumo operacional rápido com os principais pontos que devo revisar hoje.',
  },
] as const

const QUICK_ACTIONS = QUICK_CARDS.map((c) => ({ label: c.title, prompt: c.prompt }))

const streamText = async (
  fullText: string,
  onDelta: (text: string) => void,
  onDone: () => void,
) => {
  const words = fullText.split(' ')
  for (let i = 0; i < words.length; i++) {
    await new Promise((r) => setTimeout(r, 14 + Math.random() * 18))
    onDelta((i > 0 ? ' ' : '') + words[i])
  }
  onDone()
}

const ChatIA = () => {
  const [messages, setMessages] = useState<Msg[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [bootstrapping, setBootstrapping] = useState(true)
  const [aiConfigured, setAiConfigured] = useState(false)
  const [isResetting, setIsResetting] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, isLoading, scrollToBottom])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        setLoadError(false)

        try {
          const config = await fetchAiConfig()
          if (!cancelled) setAiConfigured(config.configured)
        } catch {
          // Configuração da IA pode ser feita depois pelo usuário.
        }

        let sid: string | null = null
        try {
          sid = await ensureChatSession()
        } catch {
          sid = null
        }

        if (!cancelled && sid) {
          setSessionId(sid)
          try {
            const history = await fetchChatMessages(sid)
            if (!cancelled) {
              setMessages(
                history
                  .filter((m) => m.role === 'user' || m.role === 'assistant')
                  .map((m: ChatMessageResponse) => ({
                    role: m.role as 'user' | 'assistant',
                    content: m.content,
                    createdAt: m.createdAt,
                  })),
              )
            }
          } catch {
            // Sessão ativa sem histórico é aceitável.
          }
        } else if (!cancelled) {
          setLoadError(true)
        }
      } catch {
        if (!cancelled) setLoadError(true)
      } finally {
        if (!cancelled) setBootstrapping(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const resolveSessionId = useCallback(async (): Promise<string | null> => {
    if (sessionId) return sessionId
    try {
      const sid = await ensureChatSession()
      setSessionId(sid)
      return sid
    } catch {
      return null
    }
  }, [sessionId])

  const handleSend = async (input: string) => {
    const sid = await resolveSessionId()
    if (!sid) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            'Não foi possível iniciar a sessão de chat. Verifique se o backend está em execução e se você está autenticado.',
        },
      ])
      return
    }

    const userMsg: Msg = { role: 'user', content: input, createdAt: new Date().toISOString() }
    setMessages((prev) => [...prev, userMsg])
    setIsLoading(true)

    let assistantSoFar = ''
    const upsertAssistant = (chunk: string) => {
      assistantSoFar += chunk
      setMessages((prev) => {
        const last = prev[prev.length - 1]
        if (last?.role === 'assistant') {
          return prev.map((m, i) =>
            i === prev.length - 1 ? { ...m, content: assistantSoFar } : m,
          )
        }
        return [...prev, { role: 'assistant', content: assistantSoFar }]
      })
    }

    try {
      const data = await sendChatMessage(sid, input)
      const replyText = data.answer ?? ''
      await streamText(
        replyText,
        (chunk) => {
          setIsLoading(false)
          upsertAssistant(chunk)
        },
        () => {},
      )
      setMessages((prev) => {
        const last = prev[prev.length - 1]
        if (last?.role === 'assistant') {
          return prev.map((m, i) =>
            i === prev.length - 1 ? { ...m, createdAt: data.createdAt } : m,
          )
        }
        return prev
      })
    } catch (e) {
      setIsLoading(false)
      const data = (e as { response?: { data?: { error?: string; mensagem?: string } } })?.response?.data
      const errMsg =
        data?.mensagem ??
        data?.error ??
        'Desculpe, ocorreu um erro ao gerar a resposta. Verifique se a IA está configurada no servidor.'
      setMessages((prev) => [...prev, { role: 'assistant', content: errMsg }])
    } finally {
      setIsLoading(false)
    }
  }

  const handleResetConversation = async () => {
    if (isLoading || isResetting) return

    showAlert({
      type: 'warning',
      title: 'Limpar conversa?',
      text: 'O histórico e a memória desta conversa serão apagados.',
      showCancelButton: true,
      confirmButtonText: 'Limpar conversa',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#1a3d37',
      cancelButtonColor: '#e31818',
      onConfirm: () => {
        void (async () => {
          setIsResetting(true)
          try {
            const sid = await resolveSessionId()
            if (sid) {
              await resetChatSession(sid)
            }
            const newSessionId = await ensureChatSession()
            setSessionId(newSessionId)
            setMessages([])
            if (scrollRef.current) {
              scrollRef.current.scrollTop = 0
            }
            showAlert({
              type: 'success',
              text: 'Conversa limpa com sucesso.',
              toast: true,
            })
          } catch {
            showAlert({
              type: 'error',
              text: 'Não foi possível limpar a conversa agora. Tente novamente em instantes.',
            })
          } finally {
            setIsResetting(false)
          }
        })()
      },
    })
  }

  const showQuickCards = messages.length === 0 && !bootstrapping

  return (
    <div className="chat-page">
      <header className="chat-page-header">
        <div className="chat-page-header-main">
          <div className="chat-page-header-icon" aria-hidden>
            <Sparkles size={22} />
          </div>
          <div>
            <h1 className="chat-page-title">Assistente TEKTRA</h1>
            <p className="chat-page-subtitle">
              Tire dúvidas, consulte informações e agilize operações
            </p>
          </div>
        </div>
        <div className="chat-page-header-right">
          <span className="chat-page-status">
            <span className="chat-page-status-dot" aria-hidden />
            {aiConfigured ? 'IA configurada no servidor' : 'IA não configurada no servidor'}
          </span>
          <button
            type="button"
            className="chat-page-settings-btn chat-page-reset-btn"
            aria-label="Limpar conversa"
            title="Limpar conversa"
            onClick={handleResetConversation}
            disabled={isLoading || bootstrapping || isResetting}
          >
            <RotateCcw size={18} />
          </button>
        </div>
      </header>

      <div className="chat-page-body">
        {!aiConfigured && !bootstrapping ? (
          <div className="chat-page-banner">
            A IA não está configurada no servidor. Defina OPENAI_API_KEY ou GEMINI_API_KEY no ambiente do backend.
          </div>
        ) : null}

        {loadError && !bootstrapping ? (
          <div className="chat-page-banner chat-page-banner--error">
            Falha ao conectar com o serviço de chat. Tente atualizar a página.
          </div>
        ) : null}

        {showQuickCards ? (
          <section className="chat-quick-cards" aria-label="Ações rápidas">
            {QUICK_CARDS.map((card) => {
              const Icon = card.icon
              return (
                <button
                  key={card.title}
                  type="button"
                  className="chat-quick-card"
                  onClick={() => handleSend(card.prompt)}
                  disabled={isLoading}
                >
                  <span className="chat-quick-card-icon" aria-hidden>
                    <Icon size={20} />
                  </span>
                  <span className="chat-quick-card-title">{card.title}</span>
                  <span className="chat-quick-card-subtitle">{card.subtitle}</span>
                </button>
              )
            })}
          </section>
        ) : null}

        <div ref={scrollRef} className="chat-messages-area" aria-label="Mensagens do chat">
          {bootstrapping ? (
            <div className="chat-loading-state">Carregando conversa...</div>
          ) : (
            <div className="chat-messages-inner">
              <AnimatePresence mode="popLayout">
                {messages.map((msg, i) => (
                  <ChatMessage
                    key={`${msg.role}-${i}-${msg.createdAt ?? i}`}
                    role={msg.role}
                    content={msg.content}
                    createdAt={msg.createdAt}
                  />
                ))}
              </AnimatePresence>
              {isLoading ? (
                <div className="chat-typing-row">
                  <div className="chat-message-assistant-icon" aria-hidden>
                    <Sparkles size={16} />
                  </div>
                  <div className="chat-typing-bubble">
                    <TypingIndicator />
                  </div>
                </div>
              ) : null}
              <div ref={messagesEndRef} className="chat-messages-anchor" aria-hidden />
            </div>
          )}
        </div>
      </div>

      <ChatInput onSend={handleSend} disabled={isLoading || bootstrapping} quickActions={QUICK_ACTIONS} />
    </div>
  )
}

export default ChatIA
