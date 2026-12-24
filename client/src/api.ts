// Base URL of the API server. The server's CORS settings must allow this
// client's origin.
export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

// Wraps fetch so every API call goes to the API server and sends cookies
// (needed once session-based login is added).
export function apiFetch(path: string, init?: RequestInit) {
  return fetch(`${API_URL}${path}`, { credentials: 'include', ...init })
}
