import { request } from './apiClient.js'

export function login(email, password) {
  return request('/api/auth/login', {
    method: 'POST',
    body: { email, password },
  })
}

export function fetchMe() {
  return request('/api/auth/me')
}
