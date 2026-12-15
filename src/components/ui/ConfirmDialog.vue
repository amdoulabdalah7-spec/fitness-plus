<script setup>
import { computed } from 'vue'
import { TriangleAlert } from 'lucide-vue-next'
import BaseModal from './BaseModal.vue'
import { useUiStore } from '@/stores/ui'

const ui = useUiStore()
const state = computed(() => ui.confirmState)
</script>

<template>
  <BaseModal :open="!!state" :title="state?.title || ''" width="440px" @close="ui.closeConfirm(false)">
    <div v-if="state" class="confirm">
      <div v-if="state.danger" class="confirm-icon"><TriangleAlert /></div>
      <p v-if="state.message" class="muted">{{ state.message }}</p>
      <div class="form-actions">
        <button class="btn btn-ghost" @click="ui.closeConfirm(false)">Annuler</button>
        <button class="btn" :class="state.danger ? 'btn-danger' : 'btn-primary'" @click="ui.closeConfirm(true)">
          {{ state.confirmText }}
        </button>
      </div>
    </div>
  </BaseModal>
</template>

<style scoped>
.confirm-icon {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--danger-soft);
  color: var(--danger);
  margin-bottom: 14px;
}

.confirm-icon svg { width: 24px; height: 24px; }
</style>
