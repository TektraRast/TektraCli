/** Máscara telefone BR, até 11 dígitos. */
export function formatBrazilianPhone(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11)
  if (digits.length === 0) return ''

  if (digits.length <= 2) {
    return digits.length === 1 ? `(${digits}` : `(${digits})`
  }

  const ddd = digits.slice(0, 2)
  const rest = digits.slice(2)

  if (digits.length <= 6) {
    return `(${ddd}) ${rest}`
  }

  if (rest.length <= 8) {
    return `(${ddd}) ${rest.slice(0, 4)}-${rest.slice(4)}`
  }

  return `(${ddd}) ${rest.slice(0, 5)}-${rest.slice(5)}`
}
