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
