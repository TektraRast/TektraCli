import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const raiz = resolve(__dirname, '../..')

describe('seguranca da tela e do build', () => {
  it('esconde o revelador nativo do Edge no campo de senha do login', () => {
    const css = readFileSync(resolve(raiz, 'src/pages/styles/Login.css'), 'utf8')
    expect(css).toContain('input::-ms-reveal')
    expect(css).toContain('input::-ms-clear')
    expect(css).toContain('display: none')
  })

  it('o vite nao embute chave de IA', () => {
    const vite = readFileSync(resolve(raiz, 'vite.config.ts'), 'utf8')
    expect(vite).not.toContain('OPENAI_API_KEY')
    expect(vite).not.toContain('GEMINI_API_KEY')
  })

  it('o painel nao consulta alertas em intervalo fixo', () => {
    const layout = readFileSync(resolve(raiz, 'src/layouts/AppLayout.tsx'), 'utf8')
    const pagina = readFileSync(resolve(raiz, 'src/pages/AlertasPage.tsx'), 'utf8')
    expect(layout).not.toContain('setInterval')
    expect(pagina).not.toContain('setInterval')
    expect(layout).toContain('visibilitychange')
    expect(pagina).toContain('visibilitychange')
  })
})
