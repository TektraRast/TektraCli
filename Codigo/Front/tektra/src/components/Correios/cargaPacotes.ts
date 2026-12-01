export type EventoCargaPacotes = 'entrada' | 'aba-visivel'

/** Foco da aba só relê o cadastro local. O SeuRastreio fica na abertura e na pesquisa. */
export function consultarSeuRastreio(evento: EventoCargaPacotes): boolean {
  return evento === 'entrada'
}
