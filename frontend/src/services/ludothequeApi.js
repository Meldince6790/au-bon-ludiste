const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000'

async function request(path) {
  const response = await fetch(`${API_BASE}${path}`)

  if (!response.ok) {
    let message = 'Impossible de charger les données'
    try {
      const body = await response.json()
      if (body.message) {
        message = body.message
      }
    } catch {
      // réponse non JSON
    }
    throw new Error(message)
  }

  return response.json()
}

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
