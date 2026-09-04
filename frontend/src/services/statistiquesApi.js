import { request } from './apiClient.js'

export function getStatistiques(dateDebut, dateFin) {
  const params = new URLSearchParams({ dateDebut, dateFin })
  return request(`/api/statistiques?${params}`)
}

export function createSnapshot(dateDebut, dateFin) {
  return request('/api/statistiques/snapshots', {
    method: 'POST',
    body: { dateDebut, dateFin },
  })
}

export function getSnapshots() {
  return request('/api/statistiques/snapshots')
}
