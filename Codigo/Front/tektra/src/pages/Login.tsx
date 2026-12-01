import type { FormEvent } from 'react'
import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, User } from 'lucide-react'
import './styles/Login.css'
import { login as loginRequest } from '../services/auth'
import { buscarPerfilUsuarioAtual } from '../services/usersApi'
import { getFirstAllowedPath, userCanAccessPath } from '../config/screenPermissions'

export function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? '/dashboard'

  if (localStorage.getItem('token')) {
    return <Navigate to={from} replace />
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const { token } = await loginRequest({ login, password })
      localStorage.setItem('token', token)
      try {
        const profile = await buscarPerfilUsuarioAtual()
        const destino = userCanAccessPath(from, profile.permissoesTela, profile.role)
          ? from
          : getFirstAllowedPath(profile.permissoesTela, profile.role === 'ADMIN')
        navigate(destino, { replace: true })
      } catch {
        navigate('/login', { replace: true })
        localStorage.removeItem('token')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao autenticar')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">

      {/* Fundo */}
      <div className="login-bg" aria-hidden="true" />

      {/* Grade de pontos (canto superior direito) */}
      <div className="login-dots" aria-hidden="true" />

      {/* Marca */}
      <div className="login-brand">
        <img
          className="login-brand-logo"
          src="/tektra-logo-fundo-escuro.png"
          alt="Tektra"
          decoding="async"
        />
      </div>

      {/* Card */}
      <div className="login-card">
        <div className="login-card-badge" aria-hidden="true">
          <Lock size={24} strokeWidth={2} />
        </div>

        <h2 className="login-card-title">Bem-vindo</h2>
        <p className="login-card-subtitle">Faça login para continuar</p>

        <form onSubmit={handleSubmit} noValidate>
          <div className="login-field">
            <label htmlFor="login-user">Login</label>
            <div className="login-input-wrap">
              <User size={15} className="login-input-icon" aria-hidden="true" />
              <input
                id="login-user"
                name="login"
                type="text"
                autoComplete="username"
                placeholder="Login"
                value={login}
                onChange={(e) => setLogin(e.target.value)}
              />
            </div>
          </div>

          <div className="login-field">
            <label htmlFor="login-password">Senha</label>
            <div className="login-input-wrap">
              <Lock size={15} className="login-input-icon" aria-hidden="true" />
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Senha"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="login-eye"
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          {error ? (
            <p className="login-error" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              {error}
            </p>
          ) : null}

          <button type="submit" className="login-submit" disabled={loading}>
            <span>{loading ? 'Entrando...' : 'Entrar'}</span>
            {!loading && <ArrowRight size={18} aria-hidden="true" />}
          </button>
        </form>
      </div>
    </div>
  )
}
