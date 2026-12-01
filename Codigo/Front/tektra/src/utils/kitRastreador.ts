import type { RastreadorRequest } from '../services/rastreadoresApi'
import type { KitItem } from '../types/equipamentos'

function normalizarBuscaKit(value: string | null | undefined) {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
}

/** Verifica se o rastreador corresponde a algum modelo definido no kit. */
export function rastreadorAtendeKit(rastreador: RastreadorRequest, itens: KitItem[]) {
  if (itens.length === 0) return true

  const marcaModeloTraco = normalizarBuscaKit(`${rastreador.marca ?? ''} - ${rastreador.modelo ?? ''}`)
  const marcaModeloEspaco = normalizarBuscaKit(`${rastreador.marca ?? ''} ${rastreador.modelo ?? ''}`)
  const modelo = normalizarBuscaKit(rastreador.modelo)

  return itens.some((item) => {
    const pattern = normalizarBuscaKit(item.nomeExibicao)
    return (
      pattern === marcaModeloTraco
      || pattern === marcaModeloEspaco
      || pattern.endsWith(`- ${modelo}`)
      || pattern === modelo
    )
  })
}
