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
