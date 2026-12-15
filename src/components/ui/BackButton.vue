<script setup>
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft } from 'lucide-vue-next'

/**
 * Bouton « Retour » :
 *  - revient à la page précédente de l'application s'il y en a une ;
 *  - sinon (lien ouvert directement, nouvel onglet…) va vers une page logique :
 *    meta.backTo de la route, le tableau de bord dans l'espace membre, ou l'accueil.
 */
defineProps({
  label: { type: String, default: 'Retour' },
  iconOnly: { type: Boolean, default: false },
})

const router = useRouter()
const route = useRoute()

function pageDeRepli() {
  if (route.meta.backTo) return { name: route.meta.backTo }
  if (route.path.startsWith('/espace') && route.name !== 'dashboard') return { name: 'dashboard' }
  return { name: 'home' }
}

function retour() {
  // vue-router mémorise l'URL précédente dans history.state.back
  if (window.history.state?.back) router.back()
  else router.push(pageDeRepli())
}
</script>

<template>
  <button
    type="button"
    class="btn btn-ghost btn-sm back-btn"
    :class="{ 'btn-icon': iconOnly }"
    :aria-label="label"
    :title="label"
    @click="retour"
  >
    <ArrowLeft />
    <span v-if="!iconOnly">{{ label }}</span>
  </button>
</template>

<style scoped>
.back-btn svg { transition: transform 0.15s; }
.back-btn:hover svg { transform: translateX(-3px); }
</style>
