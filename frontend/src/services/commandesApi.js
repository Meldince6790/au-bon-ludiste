import { request } from './apiClient.js'

export function fetchCommandes(filters = {}) {
  const params = new URLSearchParams()
  if (filters.statut) {
    params.set('statut', filters.statut)
  }
  if (filters.occupationId) {
    params.set('occupationId', String(filters.occupationId))
  }
  const query = params.toString()
  return request(`/api/commandes${query ? `?${query}` : ''}`)
}

export function fetchCommande(commandeId) {
  return request(`/api/commandes/${commandeId}`)
}

export function createCommande(occupationTableId) {
  return request('/api/commandes', {
    method: 'POST',
    body: { occupation_table_id: occupationTableId },
  })
}

export function patchCommande(commandeId, payload) {
  return request(`/api/commandes/${commandeId}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function addLigneCommande(commandeId, payload) {
  return request(`/api/commandes/${commandeId}/lignes`, {
    method: 'POST',
    body: payload,
  })
}

export function updateLigneCommande(commandeId, ligneId, quantite) {
  return request(`/api/commandes/${commandeId}/lignes/${ligneId}`, {
    method: 'PATCH',
    body: { quantite },
  })
}

export function deleteLigneCommande(commandeId, ligneId) {
  return request(`/api/commandes/${commandeId}/lignes/${ligneId}`, {
    method: 'DELETE',
  })
}

export function addReglement(commandeId, payload) {
  return request(`/api/commandes/${commandeId}/reglements`, {
    method: 'POST',
    body: payload,
  })
}
