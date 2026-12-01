export interface IInstalador {
  id: string
  nomeCompleto: string
  telefone: string
  email: string | null
  cep: string
  endereco: string
  numero: string
  complemento: string | null
  bairro: string
  cidade: string
  estado: string
  localizacaoCompleta: string
  valorInstalacao: number
  valorManutencao: number
  valorRetirada: number
  observacoes: string | null
  ativo: boolean
  createdAt: string
  updatedAt: string
  pagamentosEmAberto?: number
}

export interface ICriarInstaladorRequest {
  nomeCompleto: string
  telefone: string
  email?: string
  cep: string
  endereco: string
  numero: string
  complemento?: string
  bairro: string
  cidade: string
  estado: string
  valorInstalacao: number
  valorManutencao: number
  valorRetirada: number
  observacoes?: string
}

export interface IAtualizarInstaladorRequest extends ICriarInstaladorRequest {
  ativo: boolean
}
