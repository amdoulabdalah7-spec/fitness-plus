<script setup>
import { computed } from 'vue'
import { CalendarDays, Phone } from 'lucide-vue-next'
import AsyncState from '@/components/ui/AsyncState.vue'
import SeanceCard from '@/components/SeanceCard.vue'
import { coachsApi, seancesApi } from '@/api'
import { useAsync } from '@/composables/useAsync'
import { fullName, initials, isUpcoming, sortByDate } from '@/utils/format'

const props = defineProps({ id: { type: Number, required: true } })

const { data, loading, error, run } = useAsync(async () => {
  const [coach, seances] = await Promise.all([coachsApi.get(props.id), seancesApi.list().catch(() => [])])
  return { coach, seances: sortByDate(seances.filter((s) => s.id_coach === props.id && isUpcoming(s))) }
})

const coach = computed(() => data.value?.coach)
</script>

<template>
  <div class="container section" style="padding-top: 20px">

    <AsyncState :loading="loading" :error="error" @retry="run">
      <template v-if="coach">
        <div class="profile card">
          <div class="avatar avatar-lg big">{{ initials(coach) }}</div>
          <div>
            <span class="badge badge-primary">{{ coach.specialite }}</span>
            <h1 class="name">{{ fullName(coach) }}</h1>
            <p class="muted mb-0">Coach {{ coach.specialite }} chez Fitness+</p>
          </div>
          <a v-if="coach.telephone" :href="`tel:${coach.telephone}`" class="btn btn-outline tel"><Phone /> {{ coach.telephone }}</a>
        </div>

        <div class="section-head" style="margin-top: 48px">
          <h2><CalendarDays class="h-icon" /> Ses prochaines séances</h2>
        </div>
        <div v-if="data.seances.length" class="grid grid-2">
          <SeanceCard v-for="s in data.seances" :key="s.id_seance" :seance="s" :coach="coach" />
        </div>
        <p v-else class="muted">Aucune séance programmée pour l’instant.</p>
      </template>
    </AsyncState>
  </div>
</template>

<style scoped>
.profile {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 32px;
  flex-wrap: wrap;
  background:
    radial-gradient(ellipse at top right, rgba(198, 244, 50, 0.12), transparent 60%),
    var(--surface);
}

.big { width: 96px; height: 96px; font-size: 2rem; }
.name { margin: 10px 0 4px; }
.tel { margin-left: auto; }

.h-icon {
  display: inline-block;
  width: 24px;
  height: 24px;
  vertical-align: -3px;
  margin-right: 6px;
  color: var(--primary);
}
</style>
