const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000'

export async function request(path) {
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
