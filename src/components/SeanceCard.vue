<script setup>
import { computed } from 'vue'
import { Clock, DoorOpen, UserRound, Users } from 'lucide-vue-next'
import { dayNumber, formatDateLong, formatHeure, fullName, isUpcoming, monthShort } from '@/utils/format'

const props = defineProps({
  seance: { type: Object, required: true },
  coach: { type: Object, default: null },
})

const titre = computed(() => props.coach?.specialite || 'Séance collective')
const aVenir = computed(() => isUpcoming(props.seance))
</script>

<template>
  <article class="seance card card-hover" :class="{ passee: !aVenir }">
    <div class="date-block">
      <span class="day">{{ dayNumber(seance.date_seance) }}</span>
      <span class="month">{{ monthShort(seance.date_seance) }}</span>
    </div>

    <div class="content">
      <div class="row-between">
        <h3 class="card-title">{{ titre }}</h3>
        <slot name="badge">
          <span v-if="!aVenir" class="badge">Terminée</span>
        </slot>
      </div>
      <p class="muted text-sm date-long">{{ formatDateLong(seance.date_seance) }}</p>

      <ul class="meta">
        <li><Clock /> {{ formatHeure(seance.heure_debut) }} – {{ formatHeure(seance.heure_fin) }}</li>
        <li v-if="coach"><UserRound /> {{ fullName(coach) }}</li>
        <li><Users /> {{ seance.nb_max_participant }} places max</li>
        <li v-if="seance.id_salle"><DoorOpen /> Salle {{ seance.id_salle }}</li>
      </ul>

      <div v-if="$slots.actions" class="actions">
        <slot name="actions" />
      </div>
    </div>
  </article>
</template>

<style scoped>
.seance {
  display: flex;
  gap: 18px;
  padding: 18px;
}

.seance.passee { opacity: 0.6; }

.date-block {
  width: 64px;
  height: 72px;
  flex-shrink: 0;
  border-radius: 14px;
  background: var(--primary-soft);
  border: 1px solid rgba(198, 244, 50, 0.25);
  color: var(--primary);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.passee .date-block {
  background: var(--surface-2);
  border-color: var(--border);
  color: var(--muted);
}

.day {
  font-family: var(--font-display);
  font-size: 1.6rem;
  font-weight: 800;
  line-height: 1;
}

.month {
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.content { flex: 1; min-width: 0; }
.date-long { text-transform: capitalize; margin-bottom: 10px; }

.meta {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  font-size: 0.86rem;
  color: var(--text-soft);
}

.meta li { display: inline-flex; align-items: center; gap: 6px; }
.meta svg { width: 15px; height: 15px; color: var(--muted); }

.actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 14px;
}
</style>
