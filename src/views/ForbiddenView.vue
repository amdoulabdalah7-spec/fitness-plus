<script setup>
import { ShieldX } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { roleLabel } from '@/utils/format'

const auth = useAuthStore()
</script>

<template>
  <div class="container error-page">
    <div class="code-icon"><ShieldX /></div>
    <h1>Accès refusé</h1>
    <p class="muted">
      Cette page n’est pas accessible avec votre rôle
      <strong v-if="auth.isAuthenticated">({{ roleLabel(auth.role) }})</strong>.
    </p>
    <div class="row" style="justify-content: center">
      <RouterLink v-if="auth.isAuthenticated" :to="{ name: 'dashboard' }" class="btn btn-primary">Mon espace</RouterLink>
      <RouterLink to="/" class="btn btn-outline">Accueil</RouterLink>
    </div>
  </div>
</template>

<style scoped>
.error-page {
  text-align: center;
  padding: 60px 0 120px;
}

.code-icon {
  width: 80px;
  height: 80px;
  margin: 0 auto 24px;
  border-radius: 24px;
  display: grid;
  place-items: center;
  background: var(--danger-soft);
  color: var(--danger);
}

.code-icon svg { width: 40px; height: 40px; }
</style>
