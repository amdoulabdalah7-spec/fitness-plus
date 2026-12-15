<script setup>
import { reactive, ref } from 'vue'
import { CircleAlert, Lock, Mail } from 'lucide-vue-next'

/** Création d'un accès (email + mot de passe) pour une fiche adhérent ou coach. */
defineProps({ loading: { type: Boolean, default: false } })
const emit = defineEmits(['submit', 'cancel'])

const form = reactive({ email: '', password: '', confirm: '' })
const error = ref('')

function onSubmit() {
  error.value = ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return (error.value = 'Adresse email invalide.')
  if (form.password.length < 8) return (error.value = 'Le mot de passe doit contenir au moins 8 caractères.')
  if (form.password !== form.confirm) return (error.value = 'Les mots de passe ne correspondent pas.')
  emit('submit', { email: form.email.trim().toLowerCase(), password: form.password })
}
</script>

<template>
  <form novalidate @submit.prevent="onSubmit">
    <div v-if="error" class="alert alert-error" style="margin-bottom: 16px"><CircleAlert /> {{ error }}</div>
    <div class="stack">
      <div class="field">
        <label for="acc-email">Email</label>
        <div class="input-icon">
          <Mail />
          <input id="acc-email" v-model="form.email" type="email" class="input" autocomplete="off" />
        </div>
      </div>
      <div class="field">
        <label for="acc-pwd">Mot de passe provisoire</label>
        <div class="input-icon">
          <Lock />
          <input id="acc-pwd" v-model="form.password" type="password" class="input" autocomplete="new-password" />
        </div>
      </div>
      <div class="field">
        <label for="acc-confirm">Confirmer le mot de passe</label>
        <div class="input-icon">
          <Lock />
          <input id="acc-confirm" v-model="form.confirm" type="password" class="input" autocomplete="new-password" />
        </div>
      </div>
    </div>
    <div class="form-actions">
      <button type="button" class="btn btn-ghost" @click="emit('cancel')">Annuler</button>
      <button type="submit" class="btn btn-primary" :disabled="loading">
        <span v-if="loading" class="spinner spinner-sm" /> Créer l’accès
      </button>
    </div>
  </form>
</template>
