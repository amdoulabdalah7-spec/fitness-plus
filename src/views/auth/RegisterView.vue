<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { CircleAlert, Info, Lock, Mail, UserPlus } from 'lucide-vue-next'
import AuthShell from './AuthShell.vue'
import { authApi } from '@/api'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'

const auth = useAuthStore()
const ui = useUiStore()
const router = useRouter()

const form = reactive({ email: '', password: '', confirm: '' })
const loading = ref(false)
const error = ref('')

const force = computed(() => {
  const p = form.password
  let score = 0
  if (p.length >= 8) score++
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) score++
  if (/\d/.test(p)) score++
  if (/[^A-Za-z0-9]/.test(p)) score++
  return score
})
const forceLabel = computed(() => ['Trop court', 'Faible', 'Moyen', 'Bon', 'Excellent'][force.value])

async function onSubmit() {
  error.value = ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return (error.value = 'Adresse email invalide.')
  if (form.password.length < 8) return (error.value = 'Le mot de passe doit contenir au moins 8 caractères.')
  if (form.password !== form.confirm) return (error.value = 'Les mots de passe ne correspondent pas.')

  loading.value = true
  try {
    const email = form.email.trim().toLowerCase()
    await authApi.register(email, form.password)
    await auth.login(email, form.password)
    ui.toast('Compte créé, bienvenue !')
    router.replace({ name: 'dashboard' })
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthShell title="Créer un compte" subtitle="Rejoins Fitness+ en quelques secondes.">
    <form class="stack" novalidate @submit.prevent="onSubmit">
      <div v-if="error" class="alert alert-error"><CircleAlert /> {{ error }}</div>

      <div class="field">
        <label for="reg-email">Email</label>
        <div class="input-icon">
          <Mail />
          <input id="reg-email" v-model="form.email" type="email" class="input" autocomplete="email" placeholder="toi@exemple.fr" />
        </div>
      </div>

      <div class="field">
        <label for="reg-pwd">Mot de passe</label>
        <div class="input-icon">
          <Lock />
          <input id="reg-pwd" v-model="form.password" type="password" class="input" autocomplete="new-password" />
        </div>
        <div v-if="form.password" class="strength">
          <div class="bars">
            <span v-for="i in 4" :key="i" :class="{ on: i <= force }" :data-level="force" />
          </div>
          <span class="text-xs muted">{{ forceLabel }}</span>
        </div>
      </div>

      <div class="field">
        <label for="reg-confirm">Confirmer le mot de passe</label>
        <div class="input-icon">
          <Lock />
          <input id="reg-confirm" v-model="form.confirm" type="password" class="input" autocomplete="new-password" />
        </div>
      </div>

      <div class="alert alert-info">
        <Info />
        <span>Les réservations seront disponibles dès que l’équipe aura relié ton compte à ta fiche adhérent.</span>
      </div>

      <button type="submit" class="btn btn-primary btn-lg btn-block" :disabled="loading">
        <span v-if="loading" class="spinner spinner-sm" />
        <UserPlus v-else /> Créer mon compte
      </button>

      <p class="muted text-sm switch">
        Déjà inscrit ?
        <RouterLink :to="{ name: 'login' }" class="link">Connecte-toi</RouterLink>
      </p>
    </form>
  </AuthShell>
</template>

<style scoped>
.strength { display: flex; align-items: center; gap: 10px; }
.bars { display: flex; gap: 4px; flex: 1; }

.bars span {
  height: 4px;
  flex: 1;
  border-radius: 4px;
  background: var(--surface-3);
  transition: background 0.2s;
}

.bars span.on[data-level='1'] { background: var(--danger); }
.bars span.on[data-level='2'] { background: var(--warning); }
.bars span.on[data-level='3'],
.bars span.on[data-level='4'] { background: var(--primary); }

.switch { text-align: center; margin: 4px 0 0; }
.link { color: var(--primary); font-weight: 600; }
</style>
