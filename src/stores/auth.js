import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { authApi } from '@/api'
import { tokenStorage } from '@/api/http'

/**
 * Store d'authentification.
 * Le token ne contient que l'id du compte : le rôle, les droits et la fiche
 * liée sont toujours relus via GET /auth/me (comme le fait le backend).
 */
export const useAuthStore = defineStore('auth', () => {
  const token = ref(tokenStorage.get())
  const user = ref(null)
  let initPromise = null

  const isAuthenticated = computed(() => !!token.value)
  const role = computed(() => user.value?.role ?? null)
  const droits = computed(() => user.value?.droits ?? [])
  const displayName = computed(() => {
    const u = user.value
    if (!u) return ''
    if (u.prenom || u.nom) return [u.prenom, u.nom].filter(Boolean).join(' ')
    return u.email
  })

  function hasRole(...roles) {
    return !!role.value && roles.includes(role.value)
  }

  function can(droit) {
    return droits.value.includes(droit)
  }

  async function fetchMe() {
    user.value = await authApi.me()
    return user.value
  }

  async function login(email, password) {
    const res = await authApi.login(email.trim().toLowerCase(), password)
    token.value = res.token
    tokenStorage.set(res.token)
    user.value = res.utilisateur
    await fetchMe()
    return user.value
  }

  function logout() {
    token.value = null
    user.value = null
    tokenStorage.clear()
  }

  /** Appelé une seule fois au démarrage (par le guard du routeur). */
  function init() {
    if (!initPromise) {
      initPromise = (async () => {
        if (!token.value) return
        try {
          await fetchMe()
        } catch {
          logout()
        }
      })()
    }
    return initPromise
  }

  return { token, user, isAuthenticated, role, droits, displayName, hasRole, can, fetchMe, login, logout, init }
})
