import { useEffect } from 'react'
import './LoadingRipple.css'

type LoadingRippleProps = {
  active: boolean
  message?: string
}

export function LoadingRipple({ active, message = 'Carregando...' }: LoadingRippleProps) {
  useEffect(() => {
    if (!active) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [active])

  if (!active) return null

  return (
    <div className="loading-ripple" role="status" aria-live="polite" aria-label={message}>
      <div className="loading-ripple__content">
        <div className="loading-ripple__spinner" aria-hidden="true" />
        <p className="loading-ripple__message">{message}</p>
      </div>
    </div>
  )
}
