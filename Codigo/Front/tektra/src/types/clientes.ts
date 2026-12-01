export interface ICliente {
  id: string
  nome: string
  cpfCnpj: string
  telefone: string | null
  email: string | null
  cep: string | null
  endereco: string | null
  numero: string | null
  complemento: string | null
  bairro: string | null
  cidade: string | null
  estado: string | null
  ativo: boolean
  createdAt: string
  updatedAt: string
}

export interface ICriarClienteRequest {
  nome: string
  cpfCnpj: string
  telefone?: string
  email?: string
  cep?: string
  endereco?: string
  numero?: string
  complemento?: string
  bairro?: string
  cidade?: string
  estado?: string
}

export interface IAtualizarClienteRequest {
  nome: string
  cpfCnpj: string
  telefone?: string
  email?: string
  cep?: string
  endereco?: string
  numero?: string
  complemento?: string
  bairro?: string
  cidade?: string
  estado?: string
  ativo?: boolean
}
