import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Dialog } from '@mui/material'
import axios from 'axios'
import showAlert from '../../ShowAlert/showAlert'
import { AppSelect } from '../../AppSelect/AppSelect'
import type { IAtualizarInstaladorRequest, IInstalador } from '../../../types/instaladores'
import { atualizarInstalador } from '../../../services/instaladoresApi'
import { ESTADO_OPTIONS, instModalSelectSx } from './instaladorModalConstants'

type ViaCepResponse = {
  logradouro: string
  bairro: string
  localidade: string
  uf: string
  erro?: boolean
}

async function buscarCep(cep: string): Promise<ViaCepResponse | null> {
  try {
    const numbers = cep.replace(/\D/g, '')
    const res = await axios.get<ViaCepResponse>(`https://viacep.com.br/ws/${numbers}/json/`)
    if (res.data.erro) return null
    return res.data
  } catch {
    return null
  }
}

export type EditInstaladorModalProps = {
  open: boolean
  instalador: IInstalador
  onClose: () => void
  onSuccess: () => Promise<void> | void
}

function formatPhone(value: string): string {
  const numbers = value.replace(/\D/g, '').slice(0, 11)
  if (numbers.length <= 2) return numbers
  if (numbers.length <= 6) return numbers.replace(/(\d{2})(\d+)/, '($1) $2')
  if (numbers.length <= 10) return numbers.replace(/(\d{2})(\d{4})(\d+)/, '($1) $2-$3')
  return numbers.replace(/(\d{2})(\d{5})(\d+)/, '($1) $2-$3')
}

function formatCep(value: string): string {
  const numbers = value.replace(/\D/g, '').slice(0, 8)
  if (numbers.length <= 5) return numbers
  return numbers.replace(/(\d{5})(\d+)/, '$1-$2')
}

function formatMonetary(value: string): string {
  const numbers = value.replace(/\D/g, '')
  if (!numbers) return ''
  const cents = parseInt(numbers, 10)
  return (cents / 100).toFixed(2)
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function parseMonetary(value: string): number {
  return parseFloat(value.replace(',', '.')) || 0
}

function toMonetaryDisplay(value: number): string {
  return value.toFixed(2)
}

export function EditInstaladorModal({ open, instalador, onClose, onSuccess }: EditInstaladorModalProps) {
  const [saving, setSaving] = useState(false)
  const [loadingCep, setLoadingCep] = useState(false)
  const numeroRef = useRef<HTMLInputElement>(null)

  const [nomeCompleto, setNomeCompleto] = useState('')
  const [telefone, setTelefone] = useState('')
  const [email, setEmail] = useState('')
  const [cep, setCep] = useState('')
  const [endereco, setEndereco] = useState('')
  const [numero, setNumero] = useState('')
  const [complemento, setComplemento] = useState('')
  const [bairro, setBairro] = useState('')
  const [cidade, setCidade] = useState('')
  const [estado, setEstado] = useState('')
  const [valorInstalacao, setValorInstalacao] = useState('')
  const [valorManutencao, setValorManutencao] = useState('')
  const [valorRetirada, setValorRetirada] = useState('')
  const [observacoes, setObservacoes] = useState('')
  const [ativo, setAtivo] = useState(true)

  useEffect(() => {
    if (!open) return
    setSaving(false)
    setLoadingCep(false)
    setNomeCompleto(instalador.nomeCompleto)
    setTelefone(instalador.telefone)
    setEmail(instalador.email ?? '')
    setCep(instalador.cep)
    setEndereco(instalador.endereco)
    setNumero(instalador.numero)
    setComplemento(instalador.complemento ?? '')
    setBairro(instalador.bairro)
    setCidade(instalador.cidade)
    setEstado(instalador.estado)
    setValorInstalacao(toMonetaryDisplay(instalador.valorInstalacao))
    setValorManutencao(toMonetaryDisplay(instalador.valorManutencao))
    setValorRetirada(toMonetaryDisplay(instalador.valorRetirada))
    setObservacoes(instalador.observacoes ?? '')
    setAtivo(instalador.ativo)
  }, [open, instalador])

  const prevCepRef = useRef<string>('')

  useEffect(() => {
    if (cep.length !== 9) return
    if (cep === prevCepRef.current) return
    prevCepRef.current = cep
    let cancelled = false
    setLoadingCep(true)
    buscarCep(cep).then((data) => {
      if (cancelled) return
      setLoadingCep(false)
      if (!data) {
        showAlert({ type: 'warning', text: 'CEP não encontrado.', toast: true })
        return
      }
      setEndereco(data.logradouro || '')
      setBairro(data.bairro || '')
      setCidade(data.localidade || '')
      setEstado(data.uf || '')
      setTimeout(() => numeroRef.current?.focus(), 50)
    })
    return () => { cancelled = true }
  }, [cep])

  const canSubmit = useMemo(() => {
    const emailValido = email.trim() === '' || isValidEmail(email.trim())
    return (
      nomeCompleto.trim().length > 0 &&
      telefone.trim().length > 0 &&
      emailValido &&
      cep.length === 9 &&
      endereco.trim().length > 0 &&
      numero.trim().length > 0 &&
      bairro.trim().length > 0 &&
      cidade.trim().length > 0 &&
      estado.length === 2 &&
      valorInstalacao !== '' &&
      valorManutencao !== '' &&
      valorRetirada !== ''
    )
  }, [nomeCompleto, telefone, email, cep, endereco, numero, bairro, cidade, estado, valorInstalacao, valorManutencao, valorRetirada])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (saving || !canSubmit) return

    if (email.trim() !== '' && !isValidEmail(email.trim())) {
      showAlert({ type: 'warning', text: 'Informe um e-mail válido.', toast: true })
      return
    }

    const payload: IAtualizarInstaladorRequest = {
      nomeCompleto: nomeCompleto.trim(),
      telefone: telefone.trim(),
      cep: cep.trim(),
      endereco: endereco.trim(),
      numero: numero.trim(),
      bairro: bairro.trim(),
      cidade: cidade.trim(),
      estado: estado.trim(),
      valorInstalacao: parseMonetary(valorInstalacao),
      valorManutencao: parseMonetary(valorManutencao),
      valorRetirada: parseMonetary(valorRetirada),
      ativo,
      ...(email.trim() ? { email: email.trim() } : {}),
      ...(complemento.trim() ? { complemento: complemento.trim() } : {}),
      ...(observacoes.trim() ? { observacoes: observacoes.trim() } : {}),
    }

    setSaving(true)
    try {
      await atualizarInstalador(instalador.id, payload)
      showAlert({ type: 'success', text: 'Instalador atualizado com sucesso', toast: true })
      await onSuccess()
      onClose()
    } catch (error: unknown) {

      if (axios.isAxiosError(error)) {
        const message =
          (error.response?.data as { message?: string } | undefined)?.message ||
          'Não foi possível atualizar o instalador'
        showAlert({ type: 'error', text: message, toast: true })
      } else {
        showAlert({ type: 'error', text: 'Erro inesperado', toast: true })
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={(_, reason) => {
        if (reason === 'backdropClick' && saving) return
        onClose()
      }}
      fullWidth
      maxWidth="md"
      PaperProps={{ className: 'inst-modal' }}
      aria-labelledby="edit-inst-title"
    >
      <form className="inst-modal__form" onSubmit={handleSubmit}>
        <div className="inst-modal__header">
          <h2 id="edit-inst-title" className="inst-modal__title">
            Editar Instalador
          </h2>
        </div>

        <div className="inst-modal__body">
          <p className="inst-modal__section-title">Dados Pessoais</p>
          <div className="inst-modal__grid inst-modal__grid--3">
            <div className="inst-modal__field">
              <label className="inst-modal__label" htmlFor="ei-nome">
                Nome Completo <span className="inst-modal__required">*</span>
              </label>
              <input
                id="ei-nome"
                className="inst-modal__input"
                type="text"
                placeholder="Nome completo"
                value={nomeCompleto}
                onChange={(e) => setNomeCompleto(e.target.value)}
                required
                disabled={saving}
                maxLength={150}
              />
            </div>
            <div className="inst-modal__field">
              <label className="inst-modal__label" htmlFor="ei-telefone">
                Telefone <span className="inst-modal__required">*</span>
              </label>
              <input
                id="ei-telefone"
                className="inst-modal__input"
                type="tel"
                placeholder="(31) 99999-9999"
                value={telefone}
                onChange={(e) => setTelefone(formatPhone(e.target.value))}
                required
                disabled={saving}
                inputMode="tel"
              />
            </div>
            <div className="inst-modal__field">
              <label className="inst-modal__label" htmlFor="ei-email">
                E-mail
              </label>
              <input
                id="ei-email"
                className="inst-modal__input"
                type="email"
                placeholder="nome@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={saving}
                maxLength={150}
              />
            </div>
          </div>

          <p className="inst-modal__section-title">Localização</p>
          <div className="inst-modal__grid inst-modal__grid--cep-end">
            <div className="inst-modal__field">
              <label className="inst-modal__label" htmlFor="ei-cep">
                CEP <span className="inst-modal__required">*</span>
              </label>
              <div className="inst-modal__cep-wrap">
                <input
                  id="ei-cep"
                  className="inst-modal__input"
                  type="text"
                  placeholder="00000-000"
                  value={cep}
                  onChange={(e) => setCep(formatCep(e.target.value))}
                  required
                  disabled={saving}
                  inputMode="numeric"
                />
                {loadingCep && <span className="inst-modal__cep-loading" aria-label="Buscando CEP…" />}
              </div>
            </div>
            <div className="inst-modal__field">
              <label className="inst-modal__label" htmlFor="ei-endereco">
                Endereço <span className="inst-modal__required">*</span>
              </label>
              <input
                id="ei-endereco"
                className="inst-modal__input"
                type="text"
                placeholder="Rua, Avenida..."
                value={endereco}
                onChange={(e) => setEndereco(e.target.value)}
                required
                disabled={saving || loadingCep}
                maxLength={200}
              />
            </div>
            <div className="inst-modal__field">
              <label className="inst-modal__label" htmlFor="ei-numero">
                Número <span className="inst-modal__required">*</span>
              </label>
              <input
                id="ei-numero"
                ref={numeroRef}
                className="inst-modal__input"
                type="text"
                placeholder="Nº"
                value={numero}
                onChange={(e) => setNumero(e.target.value)}
                required
                disabled={saving}
                maxLength={10}
              />
            </div>
          </div>

          <div className="inst-modal__grid inst-modal__grid--4 inst-modal__grid--mt">
            <div className="inst-modal__field">
              <label className="inst-modal__label" htmlFor="ei-complemento">
                Complemento
              </label>
              <input
                id="ei-complemento"
                className="inst-modal__input"
                type="text"
                placeholder="Apto, Bloco..."
                value={complemento}
                onChange={(e) => setComplemento(e.target.value)}
                disabled={saving}
                maxLength={100}
              />
            </div>
            <div className="inst-modal__field">
              <label className="inst-modal__label" htmlFor="ei-bairro">
                Bairro <span className="inst-modal__required">*</span>
              </label>
              <input
                id="ei-bairro"
                className="inst-modal__input"
                type="text"
                placeholder="Bairro"
                value={bairro}
                onChange={(e) => setBairro(e.target.value)}
                required
                disabled={saving || loadingCep}
                maxLength={100}
              />
            </div>
            <div className="inst-modal__field">
              <label className="inst-modal__label" htmlFor="ei-cidade">
                Cidade <span className="inst-modal__required">*</span>
              </label>
              <input
                id="ei-cidade"
                className="inst-modal__input"
                type="text"
                placeholder="Cidade"
                value={cidade}
                onChange={(e) => setCidade(e.target.value)}
                required
                disabled={saving || loadingCep}
                maxLength={100}
              />
            </div>
            <div className="inst-modal__field">
              <label className="inst-modal__label" htmlFor="ei-estado">
                Estado <span className="inst-modal__required">*</span>
              </label>
              <AppSelect
                id="ei-estado"
                value={estado}
                onChange={setEstado}
                options={ESTADO_OPTIONS}
                placeholder="UF"
                aria-label="Estado"
                disabled={saving || loadingCep}
                sx={instModalSelectSx}
              />
            </div>
          </div>

          <p className="inst-modal__section-title">Valores de Serviço</p>
          <div className="inst-modal__grid inst-modal__grid--3">
            <div className="inst-modal__field">
              <label className="inst-modal__label" htmlFor="ei-val-inst">
                Valor Instalação <span className="inst-modal__required">*</span>
              </label>
              <input
                id="ei-val-inst"
                className="inst-modal__input"
                type="text"
                placeholder="0.00"
                value={valorInstalacao}
                onChange={(e) => setValorInstalacao(formatMonetary(e.target.value))}
                required
                disabled={saving}
                inputMode="numeric"
              />
            </div>
            <div className="inst-modal__field">
              <label className="inst-modal__label" htmlFor="ei-val-man">
                Valor Manutenção <span className="inst-modal__required">*</span>
              </label>
              <input
                id="ei-val-man"
                className="inst-modal__input"
                type="text"
                placeholder="0.00"
                value={valorManutencao}
                onChange={(e) => setValorManutencao(formatMonetary(e.target.value))}
                required
                disabled={saving}
                inputMode="numeric"
              />
            </div>
            <div className="inst-modal__field">
              <label className="inst-modal__label" htmlFor="ei-val-ret">
                Valor Retirada <span className="inst-modal__required">*</span>
              </label>
              <input
                id="ei-val-ret"
                className="inst-modal__input"
                type="text"
                placeholder="0.00"
                value={valorRetirada}
                onChange={(e) => setValorRetirada(formatMonetary(e.target.value))}
                required
                disabled={saving}
                inputMode="numeric"
              />
            </div>
          </div>

          <p className="inst-modal__section-title">Observações</p>
          <div className="inst-modal__field">
            <label className="inst-modal__label" htmlFor="ei-obs">
              Observações
            </label>
            <textarea
              id="ei-obs"
              className="inst-modal__textarea"
              placeholder="Informações adicionais..."
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              disabled={saving}
            />
          </div>

          <p className="inst-modal__section-title">Status</p>
          <div className="inst-modal__field">
            <label className="inst-modal__checkbox-row">
              <input
                type="checkbox"
                checked={ativo}
                onChange={(e) => setAtivo(e.target.checked)}
                disabled={saving}
              />
              <span className="inst-modal__checkbox-label">Instalador ativo</span>
            </label>
          </div>
        </div>

        <div className="inst-modal__footer">
          <button
            type="button"
            className="inst-modal__btn inst-modal__btn--cancel"
            onClick={onClose}
            disabled={saving}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="inst-modal__btn inst-modal__btn--primary"
            disabled={saving || !canSubmit}
          >
            {saving ? 'Salvando...' : 'Salvar Alterações'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
