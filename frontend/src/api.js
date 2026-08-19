import axios from 'axios'

/**
 * Shared axios instance. BASE_URL is the Vite dev server itself
 * (`/api` gets proxied to Django), or a full URL via VITE_API_URL.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
})

// 1) Attach the JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// 2) If the access token expired (401), try once with the refresh token
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true
      const refresh = localStorage.getItem('refresh')
      if (refresh) {
        try {
          const { data } = await axios.post('/api/auth/refresh/', { refresh })
          localStorage.setItem('access', data.access)
          original.headers.Authorization = `Bearer ${data.access}`
          return api(original)
        } catch {
          /* refresh failed -> stay logged out */
        }
      }
    }
    return Promise.reject(err)
  }
)

/** Turn DRF validation errors into one readable string for the UI. */
export function getApiError(error) {
  if (!error.response) return 'Network error — is the backend running?'
  const data = error.response.data
  if (typeof data === 'string') return data
  if (data.detail) return data.detail
  const parts = []
  Object.entries(data).forEach(([field, messages]) => {
    const list = Array.isArray(messages) ? messages : [messages]
    parts.push(`${field === 'non_field_errors' ? '' : field + ': '}${list.join(', ')}`)
  })
  return parts.join(' • ')
}

export default api
