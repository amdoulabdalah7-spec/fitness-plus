import { ref, shallowRef } from 'vue'

/**
 * Enveloppe un appel API : gère loading / error / data.
 *   const { data, loading, error, run } = useAsync(() => seancesApi.list(), { initial: [] })
 */
export function useAsync(fn, { immediate = true, initial = null } = {}) {
  const data = shallowRef(initial)
  const loading = ref(immediate)
  const error = ref(null)

  async function run(...args) {
    loading.value = true
    error.value = null
    try {
      data.value = await fn(...args)
      return data.value
    } catch (err) {
      error.value = err?.message || 'Une erreur est survenue'
      return undefined
    } finally {
      loading.value = false
    }
  }

  if (immediate) run()

  return { data, loading, error, run }
}
