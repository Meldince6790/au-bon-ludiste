export function formatPrix(value) {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
  }).format(Number(value))
}

export function prixToInput(value) {
  if (value === null || value === undefined) {
    return ''
  }
  return String(value)
}
