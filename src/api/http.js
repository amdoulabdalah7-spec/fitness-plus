import axios from 'axios'

/**
 * Client HTTP unique de l'application.
 * - ajoute automatiquement le token JWT (Authorization: Bearer ...)
 * - transforme toutes les erreurs en ApiError { status, message, data }
 * - prévient l'application quand le token est expiré (401)
 */

const TOKEN_KEY = 'fitness_token'

export const tokenStorage = {
  get() {
    try {
      return localStorage.getItem(TOKEN_KEY)
    } catch {
      return null
    }
  },
  set(token) {
    try {
      localStorage.setItem(TOKEN_KEY, token)
    } catch {
      /* stockage indisponible (navigation privée) */
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY)
    } catch {
      /* ignore */
    }
  },
}

export class ApiError extends Error {
  constructor(status, message, data) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

// Fonction appelée quand le serveur répond 401 alors qu'on avait un token
let unauthorizedHandler = null
export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn
}

http.interceptors.request.use((config) => {
  const token = tokenStorage.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

/** Le backend renvoie ses erreurs sous plusieurs formes : { message }, { error }, ou une simple chaîne. */
function extractMessage(status, data) {
  // 0 = pas de réponse ; 502/503/504 = le proxy Vite n'arrive pas à joindre Express
  if (status === 0 || ((status === 502 || status === 503 || status === 504) && !data?.message)) {
    return 'Serveur injoignable : l’API (port 3000) n’est pas démarrée. Lancez « npm start » dans serveur_express_10.'
  }
  let message = typeof data === 'string' && data.length < 200 ? data : data?.message || data?.error
  if (!message) {
    message = status >= 500 ? 'Erreur interne du serveur.' : `Erreur ${status}`
  }
  if (Array.isArray(data?.champs) && data.champs.length) {
    message += ` : ${data.champs.join(', ')}`
  }
  return message
}

http.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status ?? 0
    const data = error.response?.data
    const apiError = new ApiError(status, extractMessage(status, data), data)

    if (status === 401 && tokenStorage.get() && !error.config?.skipAuthRedirect) {
      unauthorizedHandler?.(apiError)
    }
    return Promise.reject(apiError)
  },
)

/** Raccourci : renvoie directement le corps de la réponse. */
export const unwrap = (promise) => promise.then((res) => res.data)

export default http
