<script setup>
import { computed, onMounted, ref } from 'vue'
import { CalendarPlus, CircleCheck, Clock3, X } from 'lucide-vue-next'
import PageHeader from '@/components/ui/PageHeader.vue'
import AsyncState from '@/components/ui/AsyncState.vue'
import SeanceCard from '@/components/SeanceCard.vue'
import { coachsApi, participationsApi, seancesApi } from '@/api'
import { useInscriptions } from '@/composables/useInscriptions'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { formatDateLong, isUpcoming, sortByDate } from '@/utils/format'

const auth = useAuthStore()
const ui = useUiStore()
const idAdherent = computed(() => auth.user?.id_adherent)

const seances = ref([])
const coachs = ref([])
const loading = ref(true)
const error = ref(null)
const onglet = ref('avenir')
const enCours = ref(null)
const inscriptions = useInscriptions()

async function load() {
  loading.value = true
  error.value = null
  try {
    const [s, c] = await Promise.all([seancesApi.list(), coachsApi.list(), inscriptions.load(idAdherent.value)])
    seances.value = s
    coachs.value = c
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  if (!idAdherent.value) {
    loading.value = false
    error.value = 'Aucune fiche adhérent n’est liée à ce compte.'
    return
  }
  load()
})

const coachById = computed(() => new Map(coachs.value.map((c) => [c.id_coach, c])))
const mesSeances = computed(() => seances.value.filter((s) => inscriptions.isInscrit(s.id_seance)))
const aVenir = computed(() => sortByDate(mesSeances.value.filter(isUpcoming)))
const passees = computed(() => sortByDate(mesSeances.value.filter((s) => !isUpcoming(s))).reverse())
const liste = computed(() => (onglet.value === 'avenir' ? aVenir.value : passees.value))

const estPresent = (s) => inscriptions.estPresent(s.id_seance)

async function annuler(seance) {
  const ok = await ui.confirm({
    title: 'Annuler cette réservation ?',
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
  <div>
    <PageHeader title="Mes séances" subtitle="Tes réservations et ton historique.">
      <template #actions>
        <RouterLink :to="{ name: 'planning' }" class="btn btn-primary"><CalendarPlus /> Réserver</RouterLink>
      </template>
    </PageHeader>

    <div class="chip-group" style="margin-bottom: 20px">
      <button class="chip" :class="{ active: onglet === 'avenir' }" @click="onglet = 'avenir'">À venir ({{ aVenir.length }})</button>
      <button class="chip" :class="{ active: onglet === 'passees' }" @click="onglet = 'passees'">Historique ({{ passees.length }})</button>
    </div>

    <AsyncState
      :loading="loading"
      :error="error"
      :empty="!liste.length"
      :empty-title="onglet === 'avenir' ? 'Aucune réservation à venir' : 'Aucune séance passée'"
      :empty-text="onglet === 'avenir' ? 'Parcours le planning pour réserver ta prochaine séance.' : ''"
      @retry="load"
    >
      <template v-if="onglet === 'avenir'" #empty-action>
        <RouterLink :to="{ name: 'planning' }" class="btn btn-primary btn-sm">Voir le planning</RouterLink>
      </template>

      <div class="grid grid-2">
        <SeanceCard v-for="s in liste" :key="s.id_seance" :seance="s" :coach="coachById.get(s.id_coach)">
          <template #badge>
            <span v-if="isUpcoming(s)" class="badge badge-success"><CircleCheck /> Réservée</span>
            <span v-else-if="estPresent(s)" class="badge badge-primary"><CircleCheck /> Présent</span>
            <span v-else class="badge badge-warning"><Clock3 /> Absent</span>
          </template>
          <template v-if="isUpcoming(s)" #actions>
            <button class="btn btn-danger btn-sm" :disabled="enCours === s.id_seance" @click="annuler(s)">
              <X /> Annuler la réservation
            </button>
          </template>
        </SeanceCard>
      </div>
    </AsyncState>
  </div>
</template>
