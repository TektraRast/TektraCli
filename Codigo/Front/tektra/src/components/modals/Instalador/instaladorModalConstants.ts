import type { AppSelectOption } from '../../AppSelect/AppSelect'

/** Sigla → nome completo (value da API continua sendo a UF de 2 letras). */
export const ESTADOS_BR_NOMES: Record<string, string> = {
  AC: 'Acre',
  AL: 'Alagoas',
  AP: 'Amapá',
  AM: 'Amazonas',
  BA: 'Bahia',
  CE: 'Ceará',
  DF: 'Distrito Federal',
  ES: 'Espírito Santo',
  GO: 'Goiás',
  MA: 'Maranhão',
  MT: 'Mato Grosso',
  MS: 'Mato Grosso do Sul',
  MG: 'Minas Gerais',
  PA: 'Pará',
  PB: 'Paraíba',
  PR: 'Paraná',
  PE: 'Pernambuco',
  PI: 'Piauí',
  RJ: 'Rio de Janeiro',
  RN: 'Rio Grande do Norte',
  RS: 'Rio Grande do Sul',
  RO: 'Rondônia',
  RR: 'Roraima',
  SC: 'Santa Catarina',
  SP: 'São Paulo',
  SE: 'Sergipe',
  TO: 'Tocantins',
}

export const ESTADOS_BR = Object.keys(ESTADOS_BR_NOMES).sort((a, b) =>
  ESTADOS_BR_NOMES[a].localeCompare(ESTADOS_BR_NOMES[b], 'pt-BR'),
)

export const ESTADO_OPTIONS: AppSelectOption[] = ESTADOS_BR.map((uf) => ({
  value: uf,
  label: `${uf} - ${ESTADOS_BR_NOMES[uf]}`,
}))

export const instModalSelectSx = {
  width: '100%',
  minWidth: 0,
} as const
