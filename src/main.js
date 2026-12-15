import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { setUnauthorizedHandler } from './api/http'
import { useAuthStore } from './stores/auth'
import { useUiStore } from './stores/ui'
import './style.css'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

// Token expiré ou invalide : on déconnecte et on renvoie vers la connexion
setUnauthorizedHandler(() => {
  useAuthStore(pinia).logout()
  useUiStore(pinia).toast('Votre session a expiré, reconnectez-vous.', 'error')
  router.push({ name: 'login', query: { redirect: router.currentRoute.value.fullPath } })
})

app.mount('#app')
