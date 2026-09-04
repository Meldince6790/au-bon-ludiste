import { request } from './apiClient.js'

export function fetchUtilisateurs() {
  return request('/api/utilisateurs')
}

export function createUtilisateur(payload) {
  return request('/api/utilisateurs', {
    method: 'POST',
    body: payload,
  })
}

export function updateUtilisateur(utilisateurId, payload) {
  return request(`/api/utilisateurs/${utilisateurId}`, {
    method: 'PATCH',
    body: payload,
  })
}
