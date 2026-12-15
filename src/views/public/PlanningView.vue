<script setup>
import { computed, ref, watch } from 'vue'
import { CalendarX, CircleCheck, LogIn, Plus, X } from 'lucide-vue-next'
import PageHeader from '@/components/ui/PageHeader.vue'
import AsyncState from '@/components/ui/AsyncState.vue'
import SeanceCard from '@/components/SeanceCard.vue'
import { coachsApi, participationsApi, seancesApi } from '@/api'
import { useAsync } from '@/composables/useAsync'
import { useInscriptions } from '@/composables/useInscriptions'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { formatDateLong, fullName, isUpcoming, sortByDate, toInputDate } from '@/utils/format'

const auth = useAuthStore()
const ui = useUiStore()

const { data, loading, error, run } = useAsync(
  async () => {
    const [seances, coachs] = await Promise.all([seancesApi.list(), coachsApi.list()])
    return { seances, coachs }
  },
  { initial: { seances: [], coachs: [] } },
)

const periode = ref('avenir')
const coachFiltre = ref('')
const coachById = computed(() => new Map(data.value.coachs.map((c) => [c.id_coach, c])))

const seancesFiltrees = computed(() => {
  let list = data.value.seances
  if (periode.value === 'avenir') list = list.filter(isUpcoming)
  if (coachFiltre.value) list = list.filter((s) => s.id_coach === Number(coachFiltre.value))
  return sortByDate(list)
})

// Regroupement par jour pour un affichage « agenda »
const parJour = computed(() => {
  const groups = new Map()
  for (const s of seancesFiltrees.value) {
    const key = toInputDate(s.date_seance)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(s)
  }
  return [...groups.entries()]
})

// ----- Réservation (adhérent connecté uniquement) -----
const idAdherent = computed(() => auth.user?.id_adherent ?? null)
const peutReserver = computed(() => auth.hasRole('adherent') && !!idAdherent.value)
const inscriptions = useInscriptions()
const enCours = ref(null)

// Un seul appel : GET /adherents/:id/participations
watch(
  idAdherent,
  (id) => {
    if (peutReserver.value) inscriptions.load(id)
  },
  { immediate: true },
)

async function reserver(seance) {
  enCours.value = seance.id_seance
  try {
    await participationsApi.inscrire(seance.id_seance)
    inscriptions.setInscrit(seance.id_seance, true)
    ui.toast('Réservation confirmée !')
  } catch (err) {
    ui.toast(err.message, 'error')
  } finally {
    enCours.value = null
  }
}

async function annuler(seance) {
  const ok = await ui.confirm({
    title: 'Annuler la réservation ?',
    message: `Séance du ${formatDateLong(seance.date_seance)}.`,
    confirmText: 'Annuler la réservation',
    danger: true,
  })
  if (!ok) return
  enCours.value = seance.id_seance
  try {
    await participationsApi.annuler(idAdherent.value, seance.id_seance)
    inscriptions.setInscrit(seance.id_seance, false)
    ui.toast('Réservation annulée', 'info')
  } catch (err) {
    ui.toast(err.message, 'error')
  } finally {
    enCours.value = null
  }
}
</script>

<template>
  <div class="container section planning">
    <PageHeader eyebrow="Planning" title="Toutes les séances" subtitle="Trouve le créneau qui te correspond et réserve ta place." />

    <div class="filters card">
      <div class="chip-group">
        <button class="chip" :class="{ active: periode === 'avenir' }" @click="periode = 'avenir'">À venir</button>
        <button class="chip" :class="{ active: periode === 'toutes' }" @click="periode = 'toutes'">Toutes</button>
      </div>
      <select v-model="coachFiltre" class="select coach-select" aria-label="Filtrer par coach">
        <option value="">Tous les coachs</option>
        <option v-for="c in data.coachs" :key="c.id_coach" :value="c.id_coach">{{ fullName(c) }} — {{ c.specialite }}</option>
      </select>
    </div>

    <div v-if="!auth.isAuthenticated" class="alert alert-info" style="margin-bottom: 24px">
      <LogIn />
      <span>
        <RouterLink :to="{ name: 'login', query: { redirect: '/planning' } }" class="fw-600" style="color: var(--primary)">Connecte-toi</RouterLink>
        pour réserver une séance.
      </span>
    </div>

    <AsyncState
      :loading="loading"
      :error="error"
      :empty="!seancesFiltrees.length"
      empty-title="Aucune séance trouvée"
      empty-text="Essaie un autre filtre ou reviens plus tard."
      @retry="run"
    >
      <template #empty-icon><CalendarX class="muted" style="width: 36px; height: 36px" /></template>

      <div class="days">
        <section v-for="[jour, seances] in parJour" :key="jour" class="day">
          <h2 class="day-title">{{ formatDateLong(seances[0].date_seance) }}</h2>
          <div class="grid grid-2">
            <SeanceCard v-for="s in seances" :key="s.id_seance" :seance="s" :coach="coachById.get(s.id_coach)">
              <template v-if="peutReserver && inscriptions.isInscrit(s.id_seance)" #badge>
                <span class="badge badge-success"><CircleCheck /> Inscrit</span>
              </template>
              <template v-if="peutReserver && isUpcoming(s)" #actions>
                <button
                  v-if="inscriptions.isInscrit(s.id_seance)"
                  class="btn btn-danger btn-sm"
                  :disabled="enCours === s.id_seance"
                  @click="annuler(s)"
                >
                  <X /> Annuler
                </button>
                <button
                  v-else
                  class="btn btn-primary btn-sm"
                  :disabled="enCours === s.id_seance || inscriptions.loading.value"
                  @click="reserver(s)"
                >
                  <span v-if="enCours === s.id_seance" class="spinner spinner-sm" />
                  <Plus v-else /> Réserver
                </button>
              </template>
            </SeanceCard>
          </div>
        </section>
      </div>
    </AsyncState>
  </div>
</template>

<style scoped>
.planning { padding-top: 20px; }

.filters {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 24px;
  padding: 14px 16px;
}

.coach-select { width: auto; min-width: 240px; }

@media (max-width: 560px) {
  .coach-select { width: 100%; min-width: 0; }
}

.days { display: flex; flex-direction: column; gap: 36px; }

.day-title {
  font-size: 1.1rem;
  text-transform: capitalize;
  color: var(--text-soft);
  padding-bottom: 12px;
  margin-bottom: 16px;
  border-bottom: 1px solid var(--border);
}
</style>
