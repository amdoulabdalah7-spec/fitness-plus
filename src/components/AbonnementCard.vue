<script setup>
import { computed } from 'vue'
import { CalendarRange, Check } from 'lucide-vue-next'
import { formatPrix } from '@/utils/format'

const props = defineProps({
  abonnement: { type: Object, required: true },
  featured: { type: Boolean, default: false },
})

const parMois = computed(() => {
  const duree = Number(props.abonnement.duree_mois)
  return duree > 0 ? Number(props.abonnement.tarif) / duree : null
})
</script>

<template>
  <article class="abo card" :class="{ featured }">
    <span v-if="featured" class="badge badge-primary ribbon">Meilleur prix / mois</span>
    <h3 class="abo-nom">{{ abonnement.nom }}</h3>
    <div class="abo-prix">
      <span class="montant">{{ formatPrix(abonnement.tarif) }}</span>
    </div>
    <p class="muted text-sm">
      <CalendarRange class="inline-icon" />
      Engagement {{ abonnement.duree_mois }} mois
    </p>
    <hr class="divider" />
    <ul class="features">
      <li v-if="parMois !== null"><Check /> soit {{ formatPrix(parMois) }} / mois</li>
      <li><Check /> Accès au planning des séances</li>
      <li><Check /> Réservation en ligne</li>
    </ul>
    <slot name="actions" />
  </article>
</template>

<style scoped>
.abo {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 28px;
  transition: transform 0.2s, border-color 0.2s;
}

.abo:hover { transform: translateY(-4px); }

.abo.featured {
  border-color: rgba(198, 244, 50, 0.5);
  background: linear-gradient(180deg, rgba(198, 244, 50, 0.08), var(--surface) 55%);
  box-shadow: var(--shadow-glow);
}

.ribbon {
  position: absolute;
  top: 20px;
  right: 20px;
}

.abo-nom {
  font-size: 1.15rem;
  margin-bottom: 18px;
  padding-right: 120px;
}

.abo:not(.featured) .abo-nom { padding-right: 0; }

.montant {
  font-family: var(--font-display);
  font-size: 2.6rem;
  font-weight: 800;
  line-height: 1;
}

.abo-prix { margin-bottom: 10px; }

.inline-icon {
  display: inline-block;
  width: 15px;
  height: 15px;
  vertical-align: -2px;
  margin-right: 4px;
}

.features {
  list-style: none;
  padding: 0;
  margin: 0 0 22px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: 0.92rem;
  color: var(--text-soft);
  flex: 1;
}

.features li { display: flex; align-items: center; gap: 10px; }
.features svg { width: 16px; height: 16px; color: var(--primary); flex-shrink: 0; }
</style>
