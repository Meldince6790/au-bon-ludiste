import { request } from './apiClient.js'

export function fetchHoraires() {
  return request('/api/horaires')
}

export function createReservation(payload) {
  return request('/api/reservations', {
    method: 'POST',
    body: payload,
  })
}

export function cancelReservationByToken(token) {
  return request('/api/reservations/annulation', {
    method: 'POST',
    body: { token },
  })
}

export function fetchReservations(filters = {}) {
  const params = new URLSearchParams()
  if (filters.statut) {
    params.set('statut', filters.statut)
  }
  if (filters.date) {
    params.set('date', filters.date)
  }
  if (filters.dateDebut) {
    params.set('dateDebut', filters.dateDebut)
  }
  if (filters.dateFin) {
    params.set('dateFin', filters.dateFin)
  }
  if (filters.email) {
    params.set('email', filters.email)
  }
  const query = params.toString()
  return request(`/api/reservations${query ? `?${query}` : ''}`)
}

export function updateReservation(reservationId, payload) {
  return request(`/api/reservations/${reservationId}`, {
    method: 'PATCH',
    body: payload,
  })
}
