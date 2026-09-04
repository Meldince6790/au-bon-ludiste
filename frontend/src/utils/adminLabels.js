export const STATUT_RESERVATION_LABELS = {
  EN_ATTENTE: 'En attente',
  CONFIRMEE: 'Confirmée',
  REFUSEE: 'Refusée',
  ANNULEE: 'Annulée',
  HONOREE: 'Honorée',
  NON_HONOREE: 'Non honorée',
}

export const JOURS_SEMAINE = {
  1: 'Lundi',
  2: 'Mardi',
  3: 'Mercredi',
  4: 'Jeudi',
  5: 'Vendredi',
  6: 'Samedi',
  7: 'Dimanche',
}

export function formatCivilDate(value) {
  if (value == null) {
    return ''
  }
  const text = String(value)
  const match = text.match(/^(\d{4}-\d{2}-\d{2})/)
  return match ? match[1] : text
}

export function formatHeure(value) {
  return value ? String(value).slice(0, 5) : ''
}
