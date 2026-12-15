<script setup>
import { computed, ref } from 'vue'
import { Search } from 'lucide-vue-next'
import PageHeader from '@/components/ui/PageHeader.vue'
import AsyncState from '@/components/ui/AsyncState.vue'
import CoachCard from '@/components/CoachCard.vue'
import { coachsApi, seancesApi } from '@/api'
import { useAsync } from '@/composables/useAsync'
import { fullName, isUpcoming } from '@/utils/format'

const { data, loading, error, run } = useAsync(
  async () => {
    const [coachs, seances] = await Promise.all([coachsApi.list(), seancesApi.list().catch(() => [])])
    return { coachs, seances }
  },
  { initial: { coachs: [], seances: [] } },
)

const recherche = ref('')
const specialite = ref('')

const specialites = computed(() => [...new Set(data.value.coachs.map((c) => c.specialite).filter(Boolean))].sort())

const coachsFiltres = computed(() => {
  const q = recherche.value.trim().toLowerCase()
  return data.value.coachs.filter(
    (c) =>
      (!specialite.value || c.specialite === specialite.value) &&
      (!q || fullName(c).toLowerCase().includes(q) || c.specialite?.toLowerCase().includes(q)),
  )
})

const nbSeances = computed(() => {
  const map = new Map()
  for (const s of data.value.seances.filter(isUpcoming)) map.set(s.id_coach, (map.get(s.id_coach) || 0) + 1)
  return map
})
</script>

<template>
  <div class="container section" style="padding-top: 20px">
    <PageHeader eyebrow="L’équipe" title="Nos coachs" subtitle="Des passionnés pour t’accompagner dans chaque discipline." />

    <div class="filters">
      <div class="input-icon search">
        <Search />
        <input v-model="recherche" class="input" placeholder="Rechercher un coach ou une discipline…" />
      </div>
      <div class="chip-group">
        <button class="chip" :class="{ active: !specialite }" @click="specialite = ''">Toutes</button>
        <button v-for="s in specialites" :key="s" class="chip" :class="{ active: specialite === s }" @click="specialite = s">
          {{ s }}
        </button>
      </div>
    </div>

    <AsyncState :loading="loading" :error="error" :empty="!coachsFiltres.length" empty-title="Aucun coach trouvé" @retry="run">
      <div class="grid grid-4">
        <CoachCard v-for="c in coachsFiltres" :key="c.id_coach" :coach="c" :nb-seances="nbSeances.get(c.id_coach) || 0" />
      </div>
    </AsyncState>
  </div>
</template>

<style scoped>
.filters {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-bottom: 28px;
}

.search { max-width: 420px; }
</style>
