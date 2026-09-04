import { request } from './apiClient.js'

export function fetchJeux(filters = {}) {
  const params = new URLSearchParams()

  if (filters.typeId !== '' && filters.typeId != null) {
    params.set('typeId', String(filters.typeId))
  }
  if (filters.age !== '' && filters.age != null) {
    params.set('age', String(filters.age))
  }
  if (filters.joueursMin !== '' && filters.joueursMin != null) {
    params.set('joueursMin', String(filters.joueursMin))
  }
  if (filters.joueursMax !== '' && filters.joueursMax != null) {
    params.set('joueursMax', String(filters.joueursMax))
  }
  if (filters.dureeMax !== '' && filters.dureeMax != null) {
    params.set('dureeMax', String(filters.dureeMax))
  }

  const query = params.toString()
  return request(`/api/jeux${query ? `?${query}` : ''}`)
}

export function fetchTypesJeu() {
  return request('/api/types-jeu')
}

export function fetchJeuxGestion() {
  return request('/api/jeux/gestion')
}

export function fetchTypesJeuGestion() {
  return request('/api/types-jeu/gestion')
}

export function createJeu(payload) {
  return request('/api/jeux', {
    method: 'POST',
    body: payload,
  })
}

export function updateJeu(jeuId, payload) {
  return request(`/api/jeux/${jeuId}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function createTypeJeu(payload) {
  return request('/api/types-jeu', {
    method: 'POST',
    body: payload,
  })
}

export function updateTypeJeu(typeId, payload) {
  return request(`/api/types-jeu/${typeId}`, {
    method: 'PATCH',
    body: payload,
  })
}
