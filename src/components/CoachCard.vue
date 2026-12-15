<script setup>
import { ArrowUpRight } from 'lucide-vue-next'
import { fullName, initials } from '@/utils/format'

defineProps({
  coach: { type: Object, required: true },
  nbSeances: { type: Number, default: null },
})
</script>

<template>
  <RouterLink :to="{ name: 'coach-detail', params: { id: coach.id_coach } }" class="coach card card-hover">
    <div class="coach-top">
      <div class="avatar avatar-lg">{{ initials(coach) }}</div>
      <ArrowUpRight class="arrow" />
    </div>
    <h3 class="card-title">{{ fullName(coach) }}</h3>
    <span class="badge badge-primary">{{ coach.specialite || 'Coach' }}</span>
    <p v-if="nbSeances !== null" class="muted text-sm mb-0 nb">
      {{ nbSeances }} séance{{ nbSeances > 1 ? 's' : '' }} à venir
    </p>
  </RouterLink>
</template>

<style scoped>
.coach {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  position: relative;
  overflow: hidden;
}

.coach::after {
  content: '';
  position: absolute;
  inset: auto -40% -60% auto;
  width: 200px;
  height: 200px;
  background: radial-gradient(circle, rgba(198, 244, 50, 0.12), transparent 70%);
  pointer-events: none;
}

.coach-top {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 8px;
}

.arrow {
  width: 20px;
  height: 20px;
  color: var(--muted);
  transition: color 0.2s, transform 0.2s;
}

.coach:hover .arrow {
  color: var(--primary);
  transform: translate(2px, -2px);
}

.nb { margin-top: 4px; }
</style>
