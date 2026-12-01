import { useMemo } from 'react'
import { Check, Info } from 'lucide-react'
import {
  SCREEN_PERMISSIONS,
  type ScreenAccessValue,
  type ScreenPermissionKey,
} from '../../../config/screenPermissions'
import './UserScreenPermissions.css'

export type UserScreenPermissionsFieldsProps = {
  accessMap: Record<ScreenPermissionKey, ScreenAccessValue>
  onChange: (key: ScreenPermissionKey, value: ScreenAccessValue) => void
  disabled?: boolean
}

export function UserScreenPermissionsFields({
  accessMap,
  onChange,
  disabled = false,
}: UserScreenPermissionsFieldsProps) {
  const grouped = useMemo(() => {
    const sections = new Map<string, typeof SCREEN_PERMISSIONS>()
    for (const screen of SCREEN_PERMISSIONS) {
      const list = sections.get(screen.section) ?? []
      list.push(screen)
      sections.set(screen.section, list)
    }
    return Array.from(sections.entries())
  }, [])

  const totalTelas = SCREEN_PERMISSIONS.length
  const selecionadas = useMemo(
    () => SCREEN_PERMISSIONS.filter((s) => accessMap[s.key] === 'yes').length,
    [accessMap],
  )

  function handleToggle(key: ScreenPermissionKey, checked: boolean) {
    onChange(key, checked ? 'yes' : 'no')
  }

  function marcarTodas() {
    if (disabled) return
    for (const screen of SCREEN_PERMISSIONS) {
      onChange(screen.key, 'yes')
    }
  }

  function limparTodas() {
    if (disabled) return
    for (const screen of SCREEN_PERMISSIONS) {
      onChange(screen.key, 'no')
    }
  }

  function toggleSecao(screens: typeof SCREEN_PERMISSIONS) {
    if (disabled) return
    const todasMarcadas = screens.every((s) => accessMap[s.key] === 'yes')
    const nextValue: ScreenAccessValue = todasMarcadas ? 'no' : 'yes'
    for (const screen of screens) {
      onChange(screen.key, nextValue)
    }
  }

  return (
    <div className="user-permissions">
      <div className="user-permissions__header">
        <div className="user-permissions__header-text">
          <h3 className="user-permissions__title">Acesso às telas</h3>
          <p className="user-permissions__hint">
            Escolha quais módulos este funcionário pode abrir no sistema.
          </p>
          <span className="user-permissions__counter" aria-live="polite">
            <strong>{selecionadas}</strong> de {totalTelas} telas selecionadas
          </span>
        </div>
        <div className="user-permissions__toolbar">
          <button
            type="button"
            className="user-permissions__toolbar-btn"
            onClick={marcarTodas}
            disabled={disabled}
          >
            Marcar todas
          </button>
          <button
            type="button"
            className="user-permissions__toolbar-btn user-permissions__toolbar-btn--ghost"
            onClick={limparTodas}
            disabled={disabled}
          >
            Limpar
          </button>
        </div>
      </div>

      <div className="user-permissions__panels">
        {grouped.map(([section, screens]) => {
          const secaoSelecionadas = screens.filter((s) => accessMap[s.key] === 'yes').length
          const secaoTodasMarcadas = secaoSelecionadas === screens.length
          return (
            <section key={section} className="user-permissions__panel">
              <div className="user-permissions__panel-head">
                <span className="user-permissions__panel-title">{section}</span>
                <span className="user-permissions__panel-meta">
                  {secaoSelecionadas}/{screens.length}
                </span>
                <button
                  type="button"
                  className={`user-permissions__panel-link${secaoTodasMarcadas ? ' user-permissions__panel-link--clear' : ''}`}
                  onClick={() => toggleSecao(screens)}
                  disabled={disabled}
                >
                  {secaoTodasMarcadas ? 'Desmarcar seção' : 'Marcar seção'}
                </button>
              </div>

              <div className="user-permissions__grid" role="group" aria-label={`Telas — ${section}`}>
                {screens.map((screen) => {
                  const checked = accessMap[screen.key] === 'yes'
                  const inputId = `perm-${screen.key}`
                  return (
                    <label
                      key={screen.key}
                      htmlFor={inputId}
                      className={`user-permissions__option${checked ? ' is-checked' : ''}`}
                    >
                      <input
                        id={inputId}
                        type="checkbox"
                        className="user-permissions__input"
                        checked={checked}
                        disabled={disabled}
                        onChange={(e) => handleToggle(screen.key, e.target.checked)}
                      />
                      <span className="user-permissions__option-label">{screen.label}</span>
                      <span className="user-permissions__option-mark" aria-hidden>
                        <Check size={13} strokeWidth={3} />
                      </span>
                    </label>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>

      <div className="user-permissions__notice" role="note">
        <Info size={15} strokeWidth={2} aria-hidden className="user-permissions__notice-icon" />
        <p className="user-permissions__notice-text">
          A gestão de usuários é reservada a administradores.
        </p>
      </div>
    </div>
  )
}
