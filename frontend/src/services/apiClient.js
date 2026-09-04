const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000'

export async function request(path, options = {}) {
  const { method = 'GET', body } = options
  const headers = {}
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (response.status === 204) {
    return null
  }

  if (!response.ok) {
    let message = 'Impossible de charger les données'
    try {
      const errorBody = await response.json()
      if (errorBody.message) {
        message = errorBody.message
      }
    } catch {
      // réponse non JSON
    }
    throw new Error(message)
  }

  return response.json()
}
