export type EquipamentoMarca = {
  id: number
  nome: string
  ativo: boolean
}

export type EquipamentoModelo = {
  id: number
  nome: string
  ativo: boolean
  marcaId: number
  marcaNome: string
}

export type EquipamentoTipo = {
  id: number
  nome: string
  ativo: boolean
}

export type AbaGerenciarEquipamentos = 'rastreadores' | 'acessorios' | 'kits'

export type TipoAcessorioResumo = {
  tipoId: number
  tipoNome: string
  ativo: boolean
  totalCadastros: number
  cadastrosPadrao: string[]
}

export type KitTipoItem = 'RASTREADOR' | 'ACESSORIO'

export type KitItem = {
  id?: number
  tipoItem: KitTipoItem
  referenciaId: string
  nomeExibicao: string
}

export type KitEquipamento = {
  id: number
  nome: string
  descricao?: string
  ativo: boolean
  itens: KitItem[]
}

export type CatalogoKitOpcao = {
  id: string
  nome: string
}

