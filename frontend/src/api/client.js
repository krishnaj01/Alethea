import axios from 'axios'

export const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

export const api = axios.create({
  baseURL: API_BASE_URL,
})

// Attach the session JWT (issued by our backend after Google login) to
// every request automatically.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// If the session token expires/is invalid, bounce back to the login screen.
// Not for the login request itself: a 401 there means "sign-in rejected",
// and the login page needs to show that error instead of being reloaded.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = error.config?.url === '/auth/google'
    if (error.response?.status === 401 && !isLoginRequest) {
      localStorage.removeItem('access_token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)
