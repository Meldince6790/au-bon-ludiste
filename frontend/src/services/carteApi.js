import { request } from './apiClient.js'

export function fetchConsommations(filters = {}) {
  const params = new URLSearchParams()

  if (filters.categorieId !== '' && filters.categorieId != null) {
    params.set('categorieId', String(filters.categorieId))
  }

  const query = params.toString()
  return request(`/api/consommations${query ? `?${query}` : ''}`)
}

export function fetchCategoriesConsommation() {
  return request('/api/categories-consommation')
}

export function fetchConsommationsGestion() {
  return request('/api/consommations/gestion')
}

export function fetchCategoriesConsommationGestion() {
  return request('/api/categories-consommation/gestion')
}

export function createCategorieConsommation(payload) {
  return request('/api/categories-consommation', {
    method: 'POST',
    body: payload,
  })
}

export function updateCategorieConsommation(categorieId, payload) {
  return request(`/api/categories-consommation/${categorieId}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function createConsommation(payload) {
  return request('/api/consommations', {
    method: 'POST',
    body: payload,
  })
}

export function updateConsommation(consommationId, payload) {
  return request(`/api/consommations/${consommationId}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function createFormatConsommation(consommationId, payload) {
  return request(`/api/consommations/${consommationId}/formats`, {
    method: 'POST',
    body: payload,
  })
}

export function updateFormatConsommation(formatId, payload) {
  return request(`/api/formats-consommation/${formatId}`, {
    method: 'PATCH',
    body: payload,
  })
}
