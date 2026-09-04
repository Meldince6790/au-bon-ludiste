import { request } from './apiClient.js'

export function fetchModesPaiement() {
  return request('/api/modes-paiement')
}
