import { ref } from 'vue'
import { adherentsApi } from '@/api'

/**
 * Participations d'un adhérent, chargées en UN seul appel :
 * GET /adherents/:id/participations
 */
export function useInscriptions() {
  const participations = ref(new Map()) // id_seance -> participation
  const loading = ref(false)

  async function load(idAdherent) {
    if (!idAdherent) {
      participations.value = new Map()
      return
    }
    loading.value = true
    try {
      const list = await adherentsApi.participations(idAdherent)
      participations.value = new Map(list.map((p) => [p.id_seance, p]))
    } catch {
      participations.value = new Map()
    } finally {
      loading.value = false
    }
  }

  const isInscrit = (idSeance) => participations.value.has(idSeance)
  const estPresent = (idSeance) => Number(participations.value.get(idSeance)?.present) === 1

  function setInscrit(idSeance, value) {
    const map = new Map(participations.value)
    if (value) map.set(idSeance, { id_seance: idSeance, present: 0 })
    else map.delete(idSeance)
    participations.value = map
  }

  function setPresent(idSeance) {
    const map = new Map(participations.value)
    map.set(idSeance, { ...map.get(idSeance), id_seance: idSeance, present: 1 })
    participations.value = map
  }

  return { participations, loading, load, isInscrit, estPresent, setInscrit, setPresent }
}
