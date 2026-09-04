import { request } from './apiClient.js'

export function fetchOccupations(filters = {}) {
  const params = new URLSearchParams()

  if (filters.ouvertes === true || filters.ouvertes === false) {
    params.set('ouvertes', String(filters.ouvertes))
  }
  if (filters.tableId) {
    params.set('tableId', String(filters.tableId))
  }

  const query = params.toString()
  return request(`/api/occupations${query ? `?${query}` : ''}`)
}

export function createOccupation(payload) {
  return request('/api/occupations', {
    method: 'POST',
    body: payload,
  })
}

export function fermerOccupation(occupationId) {
  return request(`/api/occupations/${occupationId}`, {
    method: 'PATCH',
    body: { action: 'FERMER' },
  })
}
