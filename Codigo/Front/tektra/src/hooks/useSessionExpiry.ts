import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import showAlert from '../components/ShowAlert/showAlert'

// Retorna o timestamp de expiração (em ms) lido diretamente do payload JWT.
// O payload é Base64 público — nenhuma assinatura é verificada aqui.
function lerExpiracaoToken(): number | null {
  try {
    const token = localStorage.getItem('token')
    if (!token) return null

    const partes = token.split('.')
    if (partes.length !== 3) return null

    const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/')
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join(''),
    )
    const payload = JSON.parse(json) as { exp?: number }
    if (typeof payload.exp !== 'number') return null

    // JWT `exp` é em segundos — converte para milissegundos
    return payload.exp * 1000
  } catch {
    return null
  }
}

/**
 * Hook que monitora a expiração do token JWT e:
 * - Dispara toasts SweetAlert2 aos 30, 10 e 5 minutos antes da expiração
 * - Redireciona para /login no momento exato da expiração
 * - Expõe `minutosRestantes` para uso em banners persistentes
 */
export function useSessionExpiry() {
  const navigate = useNavigate()
  const [minutosRestantes, setMinutosRestantes] = useState<number | null>(null)
  // Referência aos timers para cancelar no cleanup
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([])

  useEffect(() => {
    const expMs = lerExpiracaoToken()
    if (expMs === null) return

    const agora = Date.now()
    const totalMs = expMs - agora

    // Token já expirado antes mesmo de montar — desloga imediatamente
    if (totalMs <= 0) {
      localStorage.removeItem('token')
      navigate('/login', { replace: true })
      return
    }

    // Atualiza minutosRestantes a cada minuto
    const atualizarContador = () => {
      const restante = lerExpiracaoToken()
      if (restante === null) return
      const mins = Math.max(0, Math.floor((restante - Date.now()) / 60000))
      setMinutosRestantes(mins)
    }
    atualizarContador()
    const intervalo = setInterval(atualizarContador, 60_000)

    // ── Avisos de expiração ───────────────────────────────────────────────
    const AVISOS: { antecedenciaMs: number; texto: string; tipo: 'warning' | 'error' }[] = [
      {
        antecedenciaMs: 30 * 60 * 1000,
        texto: '⏰ Sua sessão expira em 30 minutos. Salve seu trabalho.',
        tipo: 'warning',
      },
      {
        antecedenciaMs: 10 * 60 * 1000,
        texto: '⚠️ Sua sessão expira em 10 minutos!',
        tipo: 'warning',
      },
      {
        antecedenciaMs: 5 * 60 * 1000,
        texto: '🔴 Atenção! Sua sessão expira em 5 minutos. Faça login novamente para continuar.',
        tipo: 'error',
      },
    ]

    for (const aviso of AVISOS) {
      const delay = totalMs - aviso.antecedenciaMs
      if (delay > 0) {
        const t = setTimeout(() => {
          showAlert({ type: aviso.tipo, text: aviso.texto, toast: true })
        }, delay)
        timersRef.current.push(t)
      } else if (delay > -60_000) {
        // Aviso que já deveria ter disparado há menos de 1 min: dispara agora
        const t = setTimeout(() => {
          showAlert({ type: aviso.tipo, text: aviso.texto, toast: true })
        }, 0)
        timersRef.current.push(t)
      }
    }

    // ── Logout automático na expiração ───────────────────────────────────
    const tLogout = setTimeout(() => {
      localStorage.removeItem('token')
      showAlert({
        type: 'info',
        title: 'Sessão encerrada',
        text: 'Seu tempo de sessão expirou. Faça login novamente para continuar.',
        confirmButtonText: 'Ir para login',
        onConfirm: () => {
          window.location.href = '/login'
        },
      })
    }, totalMs)
    timersRef.current.push(tLogout)

    return () => {
      clearInterval(intervalo)
      for (const t of timersRef.current) clearTimeout(t)
      timersRef.current = []
    }
  }, [navigate])

  return { minutosRestantes }
}
