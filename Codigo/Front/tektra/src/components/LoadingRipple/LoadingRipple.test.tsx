import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LoadingRipple } from './LoadingRipple'

describe('LoadingRipple', () => {
  it('nao ocupa a tela quando esta inativo', () => {
    const { container } = render(<LoadingRipple active={false} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('mostra a mensagem quando esta ativo', () => {
    render(<LoadingRipple active message="Buscando alertas" />)
    expect(screen.getByRole('status', { name: 'Buscando alertas' })).toBeInTheDocument()
  })
})
