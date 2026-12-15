<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { CircleAlert, Eye, EyeOff, Lock, LogIn, Mail } from 'lucide-vue-next'
import AuthShell from './AuthShell.vue'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'

const auth = useAuthStore()
const ui = useUiStore()
const router = useRouter()
const route = useRoute()

const form = reactive({ email: '', password: '' })
const showPwd = ref(false)
const loading = ref(false)
const error = ref('')

async function onSubmit() {
  error.value = ''
  if (!form.email.trim() || !form.password) {
    error.value = 'Renseignez votre email et votre mot de passe.'
    return
  }
  loading.value = true
  try {
    await auth.login(form.email, form.password)
    ui.toast(auth.user?.prenom ? `Bienvenue ${auth.user.prenom} !` : 'Bienvenue !')
    // On ne redirige que vers une URL interne (évite les redirections ouvertes)
    const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/') ? route.query.redirect : null
    router.replace(redirect || { name: 'dashboard' })
  } catch (err) {
    // 401 = mauvais identifiants ; sinon on affiche la vraie cause (serveur arrêté, etc.)
    error.value = err.status === 401 ? 'Email ou mot de passe incorrect.' : err.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthShell title="Connexion" subtitle="Content de te revoir ! Connecte-toi à ton espace.">
    <form class="stack" novalidate @submit.prevent="onSubmit">
      <div class="roles">
        <span class="badge">Adhérent</span>
        <span class="badge">Coach</span>
        <span class="badge badge-primary">Administrateur</span>
        <span class="text-xs muted">un seul espace de connexion pour tous</span>
      </div>

      <div v-if="error" class="alert alert-error"><CircleAlert /> {{ error }}</div>

      <div class="field">
        <label for="login-email">Email</label>
        <div class="input-icon">
          <Mail />
          <input id="login-email" v-model="form.email" type="email" class="input" autocomplete="email" placeholder="toi@exemple.fr" />
        </div>
      </div>

      <div class="field">
        <label for="login-pwd">Mot de passe</label>
        <div class="input-icon pwd">
          <Lock />
          <input
            id="login-pwd"
            v-model="form.password"
            :type="showPwd ? 'text' : 'password'"
            class="input"
            autocomplete="current-password"
            placeholder="••••••••"
          />
          <button type="button" class="eye" :aria-label="showPwd ? 'Masquer' : 'Afficher'" @click="showPwd = !showPwd">
            <EyeOff v-if="showPwd" />
            <Eye v-else />
          </button>
        </div>
      </div>

      <button type="submit" class="btn btn-primary btn-lg btn-block" :disabled="loading">
        <span v-if="loading" class="spinner spinner-sm" />
        <LogIn v-else /> Se connecter
      </button>

      <p class="muted text-sm switch">
        Pas encore de compte ?
        <RouterLink :to="{ name: 'register' }" class="link">Inscris-toi</RouterLink>
      </p>
    </form>
  </AuthShell>
</template>

<style scoped>
.roles { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.pwd .input { padding-right: 44px; }

.eye {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  color: var(--muted);
  cursor: pointer;
  padding: 6px;
  display: grid;
}

.eye svg { position: static; transform: none; width: 18px; height: 18px; }
.eye:hover { color: var(--text); }
.switch { text-align: center; margin: 4px 0 0; }
.link { color: var(--primary); font-weight: 600; }
</style>
