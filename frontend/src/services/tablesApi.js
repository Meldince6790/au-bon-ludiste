import { request } from './apiClient.js'

export function fetchTables(filters = {}) {
  const params = new URLSearchParams()
  if (filters.actif === true || filters.actif === false) {
    params.set('actif', String(filters.actif))
  }
  const query = params.toString()
  return request(`/api/tables${query ? `?${query}` : ''}`)
}

export function createTable(payload) {
  return request('/api/tables', {
    method: 'POST',
    body: payload,
  })
}

export function updateTable(tableId, payload) {
  return request(`/api/tables/${tableId}`, {
    method: 'PATCH',
    body: payload,
  })
}
