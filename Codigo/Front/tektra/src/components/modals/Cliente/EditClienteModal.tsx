import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Dialog } from '@mui/material'
import axios from 'axios'
import showAlert from '../../ShowAlert/showAlert'
import { AppSelect } from '../../AppSelect/AppSelect'
import type { IAtualizarClienteRequest, ICliente } from '../../../types/clientes'
import { atualizarCliente } from '../../../services/clientesApi'
import { ESTADO_OPTIONS, instModalSelectSx } from '../Instalador/instaladorModalConstants'
import '../InstModal.css'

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

export type EditClienteModalProps = {
  open: boolean
  cliente: ICliente
  onClose: () => void
  onSuccess: () => Promise<void> | void
}

function formatPhone(value: string): string {
  const n = value.replace(/\D/g, '').slice(0, 11)
  if (n.length <= 2) return n
  if (n.length <= 6) return n.replace(/(\d{2})(\d+)/, '($1) $2')
  if (n.length <= 10) return n.replace(/(\d{2})(\d{4})(\d+)/, '($1) $2-$3')
  return n.replace(/(\d{2})(\d{5})(\d+)/, '($1) $2-$3')
}

function formatCep(value: string): string {
  const n = value.replace(/\D/g, '').slice(0, 8)
  if (n.length <= 5) return n
  return n.replace(/(\d{5})(\d+)/, '$1-$2')
}

function formatCpfCnpj(value: string): string {
  const n = value.replace(/\D/g, '')
  if (n.length <= 11) {
    if (n.length <= 3) return n
    if (n.length <= 6) return n.replace(/(\d{3})(\d+)/, '$1.$2')
    if (n.length <= 9) return n.replace(/(\d{3})(\d{3})(\d+)/, '$1.$2.$3')
    return n.slice(0, 11).replace(/(\d{3})(\d{3})(\d{3})(\d+)/, '$1.$2.$3-$4')
  }
  const c = n.slice(0, 14)
  if (c.length <= 2) return c
  if (c.length <= 5) return c.replace(/(\d{2})(\d+)/, '$1.$2')
  if (c.length <= 8) return c.replace(/(\d{2})(\d{3})(\d+)/, '$1.$2.$3')
  if (c.length <= 12) return c.replace(/(\d{2})(\d{3})(\d{3})(\d+)/, '$1.$2.$3/$4')
  return c.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d+)/, '$1.$2.$3/$4-$5')
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function validateCpf(cpf: string): boolean {
  const n = cpf.replace(/\D/g, '')
  if (n.length !== 11 || /^(\d)\1{10}$/.test(n)) return false
  const calc = (len: number) => {
    let sum = 0
    for (let i = 0; i < len; i++) sum += parseInt(n[i]!) * (len + 1 - i)
    const rem = (sum * 10) % 11
    return rem === 10 || rem === 11 ? 0 : rem
  }
  return calc(9) === parseInt(n[9]!) && calc(10) === parseInt(n[10]!)
}

function validateCnpj(cnpj: string): boolean {
  const n = cnpj.replace(/\D/g, '')
  if (n.length !== 14 || /^(\d)\1{13}$/.test(n)) return false
  const calcDigit = (arr: string, weights: number[]) => {
    const sum = arr.split('').reduce((acc, d, i) => acc + parseInt(d) * weights[i]!, 0)
    const rem = sum % 11
    return rem < 2 ? 0 : 11 - rem
  }
  const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
  const w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
  return calcDigit(n.slice(0, 12), w1) === parseInt(n[12]!) &&
         calcDigit(n.slice(0, 13), w2) === parseInt(n[13]!)
}

function isValidCpfCnpj(value: string): boolean {
  const n = value.replace(/\D/g, '')
  if (n.length === 11) return validateCpf(value)
  if (n.length === 14) return validateCnpj(value)
  return false
}

export function EditClienteModal({ open, cliente, onClose, onSuccess }: EditClienteModalProps) {
  const [saving, setSaving] = useState(false)
  const [loadingCep, setLoadingCep] = useState(false)
  const numeroRef = useRef<HTMLInputElement>(null)
  const prevCepRef = useRef<string>('')

  const [nome, setNome] = useState('')
  const [cpfCnpj, setCpfCnpj] = useState('')
  const [telefone, setTelefone] = useState('')
  const [email, setEmail] = useState('')
  const [cep, setCep] = useState('')
  const [endereco, setEndereco] = useState('')
  const [numero, setNumero] = useState('')
  const [complemento, setComplemento] = useState('')
  const [bairro, setBairro] = useState('')
  const [cidade, setCidade] = useState('')
  const [estado, setEstado] = useState('')
  const [ativo, setAtivo] = useState(true)

  useEffect(() => {
    if (!open) return
    setSaving(false)
    setLoadingCep(false)
    setNome(cliente.nome)
    setCpfCnpj(cliente.cpfCnpj)
    setTelefone(cliente.telefone ?? '')
    setEmail(cliente.email ?? '')
    setCep(cliente.cep ?? '')
    setEndereco(cliente.endereco ?? '')
    setNumero(cliente.numero ?? '')
    setComplemento(cliente.complemento ?? '')
    setBairro(cliente.bairro ?? '')
    setCidade(cliente.cidade ?? '')
    setEstado(cliente.estado ?? '')
    setAtivo(cliente.ativo)
    prevCepRef.current = cliente.cep ?? ''
  }, [open, cliente])

  useEffect(() => {
    if (cep.length !== 9 || cep === prevCepRef.current) return
    prevCepRef.current = cep
    let cancelled = false
    setLoadingCep(true)
    buscarCep(cep).then((data) => {
      if (cancelled) return
      setLoadingCep(false)
      if (!data) { showAlert({ type: 'warning', text: 'CEP não encontrado.', toast: true }); return }
      setEndereco(data.logradouro || '')
      setBairro(data.bairro || '')
      setCidade(data.localidade || '')
      setEstado(data.uf || '')
      setTimeout(() => numeroRef.current?.focus(), 50)
    })
    return () => { cancelled = true }
  }, [cep])

  const cpfCnpjValido = useMemo(() => cpfCnpj.replace(/\D/g, '').length > 0 ? isValidCpfCnpj(cpfCnpj) : true, [cpfCnpj])

  const canSubmit = useMemo(() => {
    const emailValido = email.trim() === '' || isValidEmail(email.trim())
    return (
      nome.trim().length > 0 &&
      isValidCpfCnpj(cpfCnpj) &&
      emailValido &&
      telefone.trim().length > 0 &&
      cep.length === 9 &&
      endereco.trim().length > 0 &&
      numero.trim().length > 0 &&
      bairro.trim().length > 0 &&
      cidade.trim().length > 0 &&
      estado.length === 2
    )
  }, [nome, cpfCnpj, email, telefone, cep, endereco, numero, bairro, cidade, estado])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (saving || !canSubmit) return

    if (!isValidCpfCnpj(cpfCnpj)) {
      showAlert({ type: 'warning', text: 'CPF/CNPJ inválido.', toast: true })
      return
    }
    if (email.trim() !== '' && !isValidEmail(email.trim())) {
      showAlert({ type: 'warning', text: 'Informe um e-mail válido.', toast: true })
      return
    }

    const payload: IAtualizarClienteRequest = {
      nome: nome.trim(),
      cpfCnpj: cpfCnpj.trim(),
      ativo,
      telefone: telefone.trim(),
      cep: cep.trim(),
      endereco: endereco.trim(),
      numero: numero.trim(),
      bairro: bairro.trim(),
      cidade: cidade.trim(),
      estado: estado.trim(),
      ...(email.trim() ? { email: email.trim() } : {}),
      ...(complemento.trim() ? { complemento: complemento.trim() } : {}),
    }

    setSaving(true)
    try {
      await atualizarCliente(cliente.id, payload)
      showAlert({ type: 'success', text: 'Cliente atualizado com sucesso!', toast: true })
      await onSuccess()
      onClose()
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        const message = (error.response?.data as { message?: string; mensagem?: string } | undefined)?.message
          || (error.response?.data as { mensagem?: string } | undefined)?.mensagem
          || 'Não foi possível atualizar o cliente'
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
      onClose={(_, reason) => { if (reason === 'backdropClick' && saving) return; onClose() }}
      fullWidth
      maxWidth="md"
      PaperProps={{ className: 'inst-modal' }}
      aria-labelledby="edit-cliente-title"
    >
      <form className="inst-modal__form" onSubmit={handleSubmit}>
        <div className="inst-modal__header">
          <h2 id="edit-cliente-title" className="inst-modal__title">Editar Cliente</h2>
        </div>

        <div className="inst-modal__body">
          <p className="inst-modal__section-title">Dados do Cliente</p>
          <div className="inst-modal__grid inst-modal__grid--3">
            <div className="inst-modal__field" style={{ gridColumn: 'span 2' }}>
              <label className="inst-modal__label" htmlFor="ec-nome">
                Nome / Razão Social <span className="inst-modal__required">*</span>
              </label>
              <input
                id="ec-nome" className="inst-modal__input" type="text"
                placeholder="Nome completo ou razão social"
                value={nome} onChange={(e) => setNome(e.target.value)}
                required disabled={saving} maxLength={200}
              />
            </div>
            <div className="inst-modal__field">
              <label className="inst-modal__label" htmlFor="ec-cpfcnpj">
                CPF / CNPJ <span className="inst-modal__required">*</span>
              </label>
              <input
                id="ec-cpfcnpj"
                className={`inst-modal__input${cpfCnpj.replace(/\D/g,'').length > 0 && !cpfCnpjValido ? ' inst-modal__input--error' : ''}`}
                type="text" placeholder="000.000.000-00 ou 00.000.000/0000-00"
                value={cpfCnpj} onChange={(e) => setCpfCnpj(formatCpfCnpj(e.target.value))}
                required disabled={saving} inputMode="numeric"
              />
              {cpfCnpj.replace(/\D/g,'').length > 0 && !cpfCnpjValido && (
                <span className="inst-modal__field-error">CPF/CNPJ inválido</span>
              )}
            </div>
          </div>

          <div className="inst-modal__grid inst-modal__grid--3 inst-modal__grid--mt">
            <div className="inst-modal__field">
              <label className="inst-modal__label" htmlFor="ec-telefone">
                Telefone <span className="inst-modal__required">*</span>
              </label>
              <input
                id="ec-telefone" className="inst-modal__input" type="tel"
                placeholder="(31) 99999-9999"
                value={telefone} onChange={(e) => setTelefone(formatPhone(e.target.value))}
                required disabled={saving} inputMode="tel"
              />
            </div>
            <div className="inst-modal__field" style={{ gridColumn: 'span 2' }}>
              <label className="inst-modal__label" htmlFor="ec-email">E-mail</label>
              <input
                id="ec-email" className="inst-modal__input" type="email"
                placeholder="contato@empresa.com.br"
                value={email} onChange={(e) => setEmail(e.target.value)}
                disabled={saving} maxLength={150}
              />
            </div>
          </div>

          <p className="inst-modal__section-title">Endereço</p>
          <div className="inst-modal__grid inst-modal__grid--cep-end">
            <div className="inst-modal__field">
              <label className="inst-modal__label" htmlFor="ec-cep">
                CEP <span className="inst-modal__required">*</span>
              </label>
              <div className="inst-modal__cep-wrap">
                <input
                  id="ec-cep" className="inst-modal__input" type="text"
                  placeholder="00000-000"
                  value={cep} onChange={(e) => setCep(formatCep(e.target.value))}
                  required disabled={saving} inputMode="numeric"
                />
                {loadingCep && <span className="inst-modal__cep-loading" aria-label="Buscando CEP…" />}
              </div>
            </div>
            <div className="inst-modal__field">
              <label className="inst-modal__label" htmlFor="ec-endereco">
                Endereço <span className="inst-modal__required">*</span>
              </label>
              <input
                id="ec-endereco" className="inst-modal__input" type="text"
                placeholder="Rua, Avenida..."
                value={endereco} onChange={(e) => setEndereco(e.target.value)}
                required disabled={saving || loadingCep} maxLength={200}
              />
            </div>
            <div className="inst-modal__field">
              <label className="inst-modal__label" htmlFor="ec-numero">
                Número <span className="inst-modal__required">*</span>
              </label>
              <input
                id="ec-numero" ref={numeroRef} className="inst-modal__input" type="text"
                placeholder="Nº"
                value={numero} onChange={(e) => setNumero(e.target.value)}
                required disabled={saving} maxLength={10}
              />
            </div>
          </div>

          <div className="inst-modal__grid inst-modal__grid--4 inst-modal__grid--mt">
            <div className="inst-modal__field">
              <label className="inst-modal__label" htmlFor="ec-complemento">Complemento</label>
              <input
                id="ec-complemento" className="inst-modal__input" type="text"
                placeholder="Apto, Bloco..."
                value={complemento} onChange={(e) => setComplemento(e.target.value)}
                disabled={saving} maxLength={100}
              />
            </div>
            <div className="inst-modal__field">
              <label className="inst-modal__label" htmlFor="ec-bairro">
                Bairro <span className="inst-modal__required">*</span>
              </label>
              <input
                id="ec-bairro" className="inst-modal__input" type="text"
                placeholder="Bairro"
                value={bairro} onChange={(e) => setBairro(e.target.value)}
                required disabled={saving || loadingCep} maxLength={100}
              />
            </div>
            <div className="inst-modal__field">
              <label className="inst-modal__label" htmlFor="ec-cidade">
                Cidade <span className="inst-modal__required">*</span>
              </label>
              <input
                id="ec-cidade" className="inst-modal__input" type="text"
                placeholder="Cidade"
                value={cidade} onChange={(e) => setCidade(e.target.value)}
                required disabled={saving || loadingCep} maxLength={100}
              />
            </div>
            <div className="inst-modal__field">
              <label className="inst-modal__label" htmlFor="ec-estado">
                Estado <span className="inst-modal__required">*</span>
              </label>
              <AppSelect
                id="ec-estado"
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

          <p className="inst-modal__section-title">Status</p>
          <div className="inst-modal__field">
            <label className="inst-modal__checkbox-row">
              <input type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} disabled={saving} />
              <span className="inst-modal__checkbox-label">Cliente ativo</span>
            </label>
          </div>
        </div>

        <div className="inst-modal__footer">
          <button type="button" className="inst-modal__btn inst-modal__btn--cancel" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button type="submit" className="inst-modal__btn inst-modal__btn--primary" disabled={saving || !canSubmit}>
            {saving ? 'Salvando...' : 'Salvar Alterações'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
