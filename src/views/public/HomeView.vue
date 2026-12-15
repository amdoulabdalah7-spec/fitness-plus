<script setup>
import { computed } from 'vue'
import { ArrowRight, CalendarDays, Dumbbell, Flame, ShieldCheck, Sparkles, Timer } from 'lucide-vue-next'
import SeanceCard from '@/components/SeanceCard.vue'
import CoachCard from '@/components/CoachCard.vue'
import AbonnementCard from '@/components/AbonnementCard.vue'
import { abonnementsApi, coachsApi, seancesApi } from '@/api'
import { useAsync } from '@/composables/useAsync'
import { useAuthStore } from '@/stores/auth'
import { isUpcoming, sortByDate } from '@/utils/format'

const auth = useAuthStore()

// Les 3 appels publics partent en parallèle ; un échec n'empêche pas d'afficher le reste
const { data, loading } = useAsync(
  async () => {
    const [seances, coachs, abonnements] = await Promise.allSettled([seancesApi.list(), coachsApi.list(), abonnementsApi.list()])
    const val = (r) => (r.status === 'fulfilled' ? r.value : [])
    return { seances: val(seances), coachs: val(coachs), abonnements: val(abonnements) }
  },
  { initial: { seances: [], coachs: [], abonnements: [] } },
)

const coachById = computed(() => new Map(data.value.coachs.map((c) => [c.id_coach, c])))
const prochaines = computed(() => sortByDate(data.value.seances.filter(isUpcoming)))
const bestAbo = computed(() => {
  const list = data.value.abonnements
  if (!list.length) return null
  return list.reduce((best, a) => (a.tarif / a.duree_mois < best.tarif / best.duree_mois ? a : best))
})

const atouts = [
  { icon: CalendarDays, titre: 'Planning en temps réel', texte: 'Consultez toutes les séances à venir et réservez votre place en un clic.' },
  { icon: Dumbbell, titre: 'Coachs spécialisés', texte: 'Une équipe de coachs passionnés, chacun expert dans sa discipline.' },
  { icon: Timer, titre: 'Suivi de présence', texte: 'Vos coachs enregistrent votre présence pour suivre votre régularité.' },
  { icon: ShieldCheck, titre: 'Espace personnel', texte: 'Gérez vos informations et vos réservations depuis votre espace membre.' },
]
</script>

<template>
  <div>
    <!-- HERO -->
    <section class="hero">
      <div class="hero-glow" />
      <div class="container hero-inner">
        <div class="hero-text">
          <span class="eyebrow"><Flame style="width: 16px; height: 16px" /> Nouvelle saison</span>
          <h1 class="hero-title">
            Repousse tes <span class="text-gradient">limites</span>,<br />
            on s’occupe du reste.
          </h1>
          <p class="hero-sub">
            Séances collectives encadrées, coachs certifiés et réservation en ligne. Rejoins la communauté Fitness+ et
            progresse à ton rythme.
          </p>
          <div class="row">
            <RouterLink :to="{ name: 'planning' }" class="btn btn-primary btn-lg">
              Voir le planning <ArrowRight />
            </RouterLink>
            <RouterLink v-if="!auth.isAuthenticated" :to="{ name: 'register' }" class="btn btn-outline btn-lg">
              Créer un compte
            </RouterLink>
            <RouterLink v-else :to="{ name: 'dashboard' }" class="btn btn-outline btn-lg">Mon espace</RouterLink>
          </div>
        </div>

        <div class="hero-stats">
          <div class="hero-stat">
            <span class="hero-stat-value">{{ loading ? '–' : prochaines.length }}</span>
            <span class="hero-stat-label">séances à venir</span>
          </div>
          <div class="hero-stat">
            <span class="hero-stat-value">{{ loading ? '–' : data.coachs.length }}</span>
            <span class="hero-stat-label">coachs</span>
          </div>
          <div class="hero-stat">
            <span class="hero-stat-value">{{ loading ? '–' : data.abonnements.length }}</span>
            <span class="hero-stat-label">formules</span>
          </div>
        </div>
      </div>
    </section>

    <!-- ATOUTS -->
    <section class="section atouts-section">
      <div class="container grid grid-4">
        <div v-for="a in atouts" :key="a.titre" class="atout">
          <div class="atout-icon"><component :is="a.icon" /></div>
          <h3>{{ a.titre }}</h3>
          <p class="muted text-sm mb-0">{{ a.texte }}</p>
        </div>
      </div>
    </section>

    <!-- PROCHAINES SÉANCES -->
    <section class="section">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">Planning</span>
            <h2>Prochaines séances</h2>
          </div>
          <RouterLink :to="{ name: 'planning' }" class="btn btn-outline btn-sm">Tout le planning <ArrowRight /></RouterLink>
        </div>
        <div v-if="loading" class="grid grid-3">
          <div v-for="i in 3" :key="i" class="skeleton" style="height: 150px" />
        </div>
        <div v-else-if="prochaines.length" class="grid grid-3">
          <SeanceCard v-for="s in prochaines.slice(0, 3)" :key="s.id_seance" :seance="s" :coach="coachById.get(s.id_coach)" />
        </div>
        <p v-else class="muted">Aucune séance programmée pour le moment. Revenez bientôt !</p>
      </div>
    </section>

    <!-- COACHS -->
    <section v-if="data.coachs.length" class="section">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">L’équipe</span>
            <h2>Nos coachs</h2>
          </div>
          <RouterLink :to="{ name: 'coachs' }" class="btn btn-outline btn-sm">Tous les coachs <ArrowRight /></RouterLink>
        </div>
        <div class="grid grid-4">
          <CoachCard v-for="c in data.coachs.slice(0, 4)" :key="c.id_coach" :coach="c" />
        </div>
      </div>
    </section>

    <!-- ABONNEMENTS -->
    <section v-if="data.abonnements.length" class="section">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">Tarifs</span>
            <h2>Choisis ta formule</h2>
          </div>
          <RouterLink :to="{ name: 'abonnements' }" class="btn btn-outline btn-sm">Comparer <ArrowRight /></RouterLink>
        </div>
        <div class="grid grid-3">
          <AbonnementCard
            v-for="a in data.abonnements.slice(0, 3)"
            :key="a.id_abonnement ?? a.nom"
            :abonnement="a"
            :featured="bestAbo === a"
          />
        </div>
      </div>
    </section>

    <!-- CTA -->
    <section v-if="!auth.isAuthenticated" class="section">
      <div class="container">
        <div class="cta">
          <Sparkles class="cta-icon" />
          <h2>Prêt à commencer ?</h2>
          <p class="muted">Crée ton compte en 30 secondes et réserve ta première séance.</p>
          <div class="row" style="justify-content: center">
            <RouterLink :to="{ name: 'register' }" class="btn btn-primary btn-lg">Rejoindre Fitness+</RouterLink>
            <RouterLink :to="{ name: 'login' }" class="btn btn-ghost btn-lg">J’ai déjà un compte</RouterLink>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.hero {
  position: relative;
  overflow: hidden;
  padding: 120px 0 88px;
  min-height: 620px;
  display: flex;
  align-items: flex-end;
  border-bottom: 1px solid var(--border);
  background-color: var(--bg);
  /* Photo de fond + dégradés sombres pour garder le texte lisible
     (photo Unsplash, licence libre : public/images/hero.jpg) */
  background-image:
    linear-gradient(90deg, rgba(10, 13, 20, 0.97) 0%, rgba(10, 13, 20, 0.85) 40%, rgba(10, 13, 20, 0.35) 100%),
    linear-gradient(0deg, var(--bg) 0%, rgba(10, 13, 20, 0) 40%),
    url('/images/hero.jpg');
  background-size: cover;
  background-position: center 30%;
  background-repeat: no-repeat;
}

@media (max-width: 860px) {
  .hero {
    min-height: 0;
    background-image:
      linear-gradient(0deg, rgba(10, 13, 20, 0.97) 20%, rgba(10, 13, 20, 0.75) 100%),
      url('/images/hero.jpg');
    background-position: 65% center;
  }
}

.hero-glow {
  position: absolute;
  width: 720px;
  height: 720px;
  right: -200px;
  top: -260px;
  background: radial-gradient(circle, rgba(198, 244, 50, 0.18), transparent 65%);
  pointer-events: none;
}

.hero-inner {
  position: relative;
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: 48px;
  align-items: end;
}

.hero-title {
  font-size: clamp(2.4rem, 6vw, 4.2rem);
  line-height: 1.02;
  letter-spacing: -0.03em;
  margin-bottom: 20px;
}

.hero-sub {
  font-size: 1.1rem;
  color: var(--text-soft);
  max-width: 540px;
  margin-bottom: 32px;
}

.hero-stats {
  display: grid;
  gap: 14px;
}

.hero-stat {
  display: flex;
  align-items: baseline;
  gap: 14px;
  padding: 18px 22px;
  border-radius: var(--radius);
  background: rgba(19, 24, 38, 0.7);
  border: 1px solid var(--border);
  backdrop-filter: blur(8px);
}

.hero-stat-value {
  font-family: var(--font-display);
  font-size: 2.4rem;
  font-weight: 800;
  color: var(--primary);
  line-height: 1;
  min-width: 64px;
}

.hero-stat-label { color: var(--text-soft); font-weight: 500; }

@media (max-width: 860px) {
  .hero { padding: 64px 0 48px; }
  .hero-inner { grid-template-columns: 1fr; }
  .hero-stats { grid-template-columns: repeat(3, 1fr); }
  .hero-stat { flex-direction: column; gap: 4px; padding: 14px; }
  .hero-stat-value { font-size: 1.8rem; min-width: 0; }
  .hero-stat-label { font-size: 0.8rem; }
}

.atouts-section { padding: 56px 0; border-bottom: 1px solid var(--border); }

.atout-icon {
  width: 46px;
  height: 46px;
  border-radius: 13px;
  display: grid;
  place-items: center;
  background: var(--primary-soft);
  color: var(--primary);
  margin-bottom: 16px;
}

.atout-icon svg { width: 22px; height: 22px; }
.atout h3 { font-size: 1.05rem; }

.cta {
  text-align: center;
  padding: 64px 24px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(198, 244, 50, 0.3);
  background:
    radial-gradient(ellipse at top, rgba(198, 244, 50, 0.14), transparent 60%),
    var(--surface);
}

.cta-icon {
  width: 36px;
  height: 36px;
  color: var(--primary);
  margin: 0 auto 16px;
}
</style>
