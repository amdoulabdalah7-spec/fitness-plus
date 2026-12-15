<script setup>
import { CircleAlert, Inbox, RotateCcw } from 'lucide-vue-next'

/**
 * Gère l'affichage des 3 états d'un appel API : chargement, erreur, vide.
 * Le contenu (slot par défaut) n'est affiché que quand tout va bien.
 */
defineProps({
  loading: { type: Boolean, default: false },
  error: { type: String, default: null },
  empty: { type: Boolean, default: false },
  emptyTitle: { type: String, default: 'Rien à afficher' },
  emptyText: { type: String, default: '' },
})
const emit = defineEmits(['retry'])
</script>

<template>
  <div v-if="loading" class="state">
    <div class="spinner" />
    <span class="muted text-sm">Chargement…</span>
  </div>

  <div v-else-if="error" class="state state-error">
    <CircleAlert class="state-icon" />
    <p class="mb-0">{{ error }}</p>
    <button class="btn btn-outline btn-sm" @click="emit('retry')"><RotateCcw /> Réessayer</button>
  </div>

  <div v-else-if="empty" class="state">
    <slot name="empty-icon"><Inbox class="state-icon" /></slot>
    <p class="fw-600 mb-0">{{ emptyTitle }}</p>
    <p v-if="emptyText" class="muted text-sm mb-0">{{ emptyText }}</p>
    <slot name="empty-action" />
  </div>

  <slot v-else />
</template>

<style scoped>
.state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  text-align: center;
  padding: 56px 20px;
  border: 1px dashed var(--border);
  border-radius: var(--radius);
  background: var(--bg-soft);
}

.state-icon {
  width: 36px;
  height: 36px;
  color: var(--muted);
}

.state-error .state-icon { color: var(--danger); }
</style>
