import { clearToken, getToken } from './tokenStorage.js'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000'

const unauthorizedListeners = new Set()

export function onUnauthorized(listener) {
  unauthorizedListeners.add(listener)
  return () => unauthorizedListeners.delete(listener)
}

function notifyUnauthorized() {
  clearToken()
  for (const listener of unauthorizedListeners) {
    listener()
  }
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function request(path, options = {}) {
  const { method = 'GET', body } = options
  const headers = {}
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  const token = getToken()
  if (token) {
    headers.Authorization = `Bearer ${token}`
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
    if (response.status === 401 && token && path !== '/api/auth/login') {
      notifyUnauthorized()
    }

    let message = 'Impossible de charger les données'
    try {
      const errorBody = await response.json()
      if (errorBody.message) {
        message = errorBody.message
      }
    } catch {
      // réponse non JSON
    }
    throw new ApiError(message, response.status)
  }

  return response.json()
}
