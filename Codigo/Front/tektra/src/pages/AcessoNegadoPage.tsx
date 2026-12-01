import { ShieldOff } from 'lucide-react'
import './styles/AcessoNegadoPage.css'

export function AcessoNegadoPage() {
  return (
    <div className="acesso-negado">
      <div className="acesso-negado__card">
        <span className="acesso-negado__icon" aria-hidden>
          <ShieldOff size={40} />
        </span>
        <h1 className="acesso-negado__title">Acesso negado</h1>
        <p className="acesso-negado__text">
          Você não possui permissão para acessar nenhuma tela do sistema. Entre em contato com um
          administrador para liberar seu acesso.
        </p>
      </div>
    </div>
  )
}
