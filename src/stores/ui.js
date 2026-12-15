import { defineStore } from 'pinia'
import { ref } from 'vue'

/** Notifications (toasts) et boîte de confirmation globales. */
export const useUiStore = defineStore('ui', () => {
  const toasts = ref([])
  const confirmState = ref(null)
  let nextId = 1

  function toast(message, type = 'success', duration = 4000) {
    const id = nextId++
    toasts.value.push({ id, message, type })
    setTimeout(() => dismiss(id), duration)
  }

  function dismiss(id) {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }

  /**
   * Ouvre une boîte de confirmation et renvoie une promesse (true / false).
   * ex : if (await ui.confirm({ title: 'Supprimer ?', danger: true })) ...
   */
  function confirm({ title, message = '', confirmText = 'Confirmer', danger = false }) {
    return new Promise((resolve) => {
      confirmState.value = { title, message, confirmText, danger, resolve }
    })
  }

  function closeConfirm(result) {
    confirmState.value?.resolve(result)
    confirmState.value = null
  }

  return { toasts, toast, dismiss, confirmState, confirm, closeConfirm }
})
