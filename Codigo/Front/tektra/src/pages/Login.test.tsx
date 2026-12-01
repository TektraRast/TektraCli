import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Login } from './Login'
import { login } from '../services/auth'
import { buscarPerfilUsuarioAtual } from '../services/usersApi'

vi.mock('../services/auth', () => ({
  login: vi.fn(),
}))

vi.mock('../services/usersApi', () => ({
  buscarPerfilUsuarioAtual: vi.fn(),
}))

describe('Login', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.mocked(login).mockReset()
    vi.mocked(buscarPerfilUsuarioAtual).mockReset()
  })

  it('mostra um unico botao de revelar senha', () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>,
    )

    expect(screen.getAllByRole('button', { name: /mostrar senha/i })).toHaveLength(1)
    expect(document.querySelectorAll('.login-eye')).toHaveLength(1)
    expect(document.querySelectorAll('input[type="password"]')).toHaveLength(1)
  })

  it('envia login e senha ao entrar', async () => {
    vi.mocked(login).mockResolvedValue({ token: 'token-de-teste' })
    vi.mocked(buscarPerfilUsuarioAtual).mockResolvedValue({
      id: '1',
      name: 'Helena',
      email: 'ana@tektra.local',
      role: 'ADMIN',
      telefone: null,
      permissoesTela: [],
      createdAt: '2026-11-25T00:00:00',
    })

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Login />
      </MemoryRouter>,
    )

    await userEvent.type(screen.getByLabelText('Login'), 'ana')
    await userEvent.type(screen.getByLabelText('Senha'), 'segredo')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(login).toHaveBeenCalledWith({ login: 'ana', password: 'segredo' })
  })
})
