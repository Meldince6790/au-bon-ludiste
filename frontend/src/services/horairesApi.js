import { request } from './apiClient.js'

export function fetchHoraires() {
  return request('/api/horaires')
}

export function updateHoraire(horaireId, payload) {
  return request(`/api/horaires/${horaireId}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function fetchFermeturesExceptionnelles() {
  return request('/api/fermetures-exceptionnelles')
}

export function createFermetureExceptionnelle(payload) {
  return request('/api/fermetures-exceptionnelles', {
    method: 'POST',
    body: payload,
  })
}

export function updateFermetureExceptionnelle(fermetureId, payload) {
  return request(`/api/fermetures-exceptionnelles/${fermetureId}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function deleteFermetureExceptionnelle(fermetureId) {
  return request(`/api/fermetures-exceptionnelles/${fermetureId}`, {
    method: 'DELETE',
  })
}
