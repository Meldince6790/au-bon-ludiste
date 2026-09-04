import { request } from './apiClient.js'

export function fetchModesPaiement() {
  return request('/api/modes-paiement')
}

export function createModePaiement(payload) {
  return request('/api/modes-paiement', {
    method: 'POST',
    body: payload,
  })
}

export function updateModePaiement(modeId, payload) {
  return request(`/api/modes-paiement/${modeId}`, {
    method: 'PATCH',
    body: payload,
  })
}
