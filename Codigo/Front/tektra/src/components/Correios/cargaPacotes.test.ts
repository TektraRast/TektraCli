import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { consultarSeuRastreio } from './cargaPacotes'

const pasta = dirname(fileURLToPath(import.meta.url))

describe('carga de encomendas', () => {
  it('consulta o SeuRastreio na entrada e só o banco quando a aba volta', () => {
    expect(consultarSeuRastreio('entrada')).toBe(true)
    expect(consultarSeuRastreio('aba-visivel')).toBe(false)
  })

  it('não deixa intervalo de 5 minutos nas telas de pacotes', () => {
    const pagina = readFileSync(resolve(pasta, '../../pages/CorreiosPacotesPage.tsx'), 'utf8')
    const componente = readFileSync(resolve(pasta, 'RastreamentoCorreios.tsx'), 'utf8')

    expect(pagina).not.toContain('setInterval')
    expect(componente).not.toContain('setInterval')
    expect(pagina).not.toContain('5 * 60 * 1000')
    expect(componente).not.toContain('5 * 60 * 1000')
    expect(pagina).toContain('visibilitychange')
    expect(componente).toContain('visibilitychange')
    expect(pagina).toContain("carregarPacotes('aba-visivel')")
  })
})
