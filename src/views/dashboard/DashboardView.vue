<script setup>
import { computed, onMounted, ref } from 'vue'
import {
  ArrowRight,
  BadgeEuro,
  CalendarCheck,
  CalendarClock,
  CalendarCog,
  CalendarDays,
  Dumbbell,
  Hourglass,
  KeyRound,
  UserRound,
  Users,
} from 'lucide-vue-next'
import PageHeader from '@/components/ui/PageHeader.vue'
import StatCard from '@/components/ui/StatCard.vue'
import SeanceCard from '@/components/SeanceCard.vue'
import { abonnementsApi, adherentsApi, coachsApi, seancesApi } from '@/api'
import { useInscriptions } from '@/composables/useInscriptions'
import { useAuthStore } from '@/stores/auth'
import { isUpcoming, roleLabel, sortByDate } from '@/utils/format'

const auth = useAuthStore()
const loading = ref(true)
const seances = ref([])
const coachs = ref([])
const adherents = ref([])
const abonnements = ref([])
const inscriptions = useInscriptions()

const coachById = computed(() => new Map(coachs.value.map((c) => [c.id_coach, c])))
const aVenir = computed(() => sortByDate(seances.value.filter(isUpcoming)))

// Adhérent : séances réservées
const mesReservations = computed(() => aVenir.value.filter((s) => inscriptions.isInscrit(s.id_seance)))
// Coach : séances qu'il anime
const mesSeancesCoach = computed(() => aVenir.value.filter((s) => s.id_coach === auth.user?.id_coach))
// Liste affichée dans le bloc « prochaines séances » selon le rôle
const listeSeances = computed(() =>
  auth.hasRole('adherent') ? mesReservations.value : auth.hasRole('coach') ? mesSeancesCoach.value : aVenir.value,
)

const salutation = computed(() => {
  const h = new Date().getHours()
  return h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir'
})

const settled = (r) => (r.status === 'fulfilled' ? r.value : [])

onMounted(async () => {
  const role = auth.role
  const calls = [seancesApi.list(), coachsApi.list()]
  if (role === 'coach' || role === 'admin') calls.push(adherentsApi.list())
  if (role === 'admin') calls.push(abonnementsApi.list())

  // Tous les appels partent en parallèle (y compris les réservations de l'adhérent)
  const [[s, c, a, ab]] = await Promise.all([
    Promise.allSettled(calls),
    role === 'adherent' ? inscriptions.load(auth.user?.id_adherent) : null,
  ])
  seances.value = settled(s)
  coachs.value = settled(c)
  if (a) adherents.value = settled(a)
  if (ab) abonnements.value = settled(ab)
  loading.value = false
})
</script>

<template>
  <div>
    <PageHeader
      :eyebrow="roleLabel(auth.role)"
      :title="`${salutation}${auth.user?.prenom ? ', ' + auth.user.prenom : ''} 👋`"
      subtitle="Voici un aperçu de ton activité."
    />

    <!-- Compte sans rôle : pas encore relié à une fiche -->
    <div v-if="!auth.role" class="card pending">
      <Hourglass class="pending-icon" />
      <div>
        <h3>Compte en attente d’activation</h3>
        <p class="muted mb-0">
          Ton compte <strong>{{ auth.user?.email }}</strong> n’est pas encore relié à une fiche adhérent. Rapproche-toi de
          l’accueil de la salle. En attendant, tu peux consulter le planning et nos coachs.
        </p>
        <div class="row" style="margin-top: 16px">
          <RouterLink :to="{ name: 'planning' }" class="btn btn-primary btn-sm">Voir le planning</RouterLink>
          <RouterLink :to="{ name: 'coachs' }" class="btn btn-outline btn-sm">Nos coachs</RouterLink>
        </div>
      </div>
    </div>

    <template v-else>
      <!-- Statistiques selon le rôle -->
      <div class="grid grid-4 stats">
        <template v-if="auth.hasRole('adherent')">
          <StatCard label="Réservations à venir" :value="loading ? '–' : mesReservations.length" :icon="CalendarCheck" />
          <StatCard label="Séances au planning" :value="loading ? '–' : aVenir.length" :icon="CalendarDays" tone="info" />
          <StatCard label="Coachs disponibles" :value="loading ? '–' : coachs.length" :icon="Dumbbell" tone="accent" />
        </template>
        <template v-else-if="auth.hasRole('coach')">
          <StatCard label="Mes séances à venir" :value="loading ? '–' : mesSeancesCoach.length" :icon="CalendarClock" />
          <StatCard label="Adhérents" :value="loading ? '–' : adherents.length" :icon="Users" tone="info" />
          <StatCard label="Séances au planning" :value="loading ? '–' : aVenir.length" :icon="CalendarDays" tone="accent" />
        </template>
        <template v-else>
          <StatCard label="Adhérents" :value="loading ? '–' : adherents.length" :icon="Users" />
          <StatCard label="Coachs" :value="loading ? '–' : coachs.length" :icon="Dumbbell" tone="accent" />
          <StatCard label="Séances à venir" :value="loading ? '–' : aVenir.length" :icon="CalendarDays" tone="info" />
          <StatCard label="Abonnements" :value="loading ? '–' : abonnements.length" :icon="BadgeEuro" tone="success" />
        </template>
      </div>

      <div class="dash-grid">
        <!-- Prochaines séances -->
        <section>
          <div class="row-between block-head">
            <h2 class="block-title">
              {{ auth.hasRole('adherent') ? 'Mes prochaines séances' : auth.hasRole('coach') ? 'Mes prochains cours' : 'Prochaines séances' }}
            </h2>
            <RouterLink
              :to="auth.hasRole('adherent') ? { name: 'mes-seances' } : { name: 'gestion-seances' }"
              class="btn btn-ghost btn-sm"
            >
              Tout voir <ArrowRight />
            </RouterLink>
          </div>

          <div v-if="loading" class="stack">
            <div v-for="i in 2" :key="i" class="skeleton" style="height: 130px" />
          </div>
          <template v-else>
            <div v-if="listeSeances.length" class="stack">
              <SeanceCard
                v-for="s in listeSeances.slice(0, 3)"
                :key="s.id_seance"
                :seance="s"
                :coach="coachById.get(s.id_coach)"
              />
            </div>
            <div v-else class="card empty">
              <p class="muted mb-0">Aucune séance prévue.</p>
              <RouterLink v-if="auth.hasRole('adherent')" :to="{ name: 'planning' }" class="btn btn-primary btn-sm">
                Réserver une séance
              </RouterLink>
              <RouterLink v-else :to="{ name: 'gestion-seances' }" class="btn btn-primary btn-sm">Créer une séance</RouterLink>
            </div>
          </template>
        </section>

        <!-- Raccourcis + compte -->
        <aside class="stack">
          <div class="card">
            <h3>Raccourcis</h3>
            <div class="shortcuts">
              <RouterLink v-if="auth.hasRole('adherent')" :to="{ name: 'planning' }" class="shortcut">
                <CalendarDays /> Réserver une séance
              </RouterLink>
              <RouterLink :to="{ name: 'profil' }" class="shortcut"><UserRound /> Mon profil</RouterLink>
              <RouterLink v-if="auth.hasRole('coach', 'admin')" :to="{ name: 'gestion-seances' }" class="shortcut">
                <CalendarCog /> Gérer les séances
              </RouterLink>
              <RouterLink v-if="auth.hasRole('coach', 'admin')" :to="{ name: 'adherents' }" class="shortcut">
                <Users /> Liste des adhérents
              </RouterLink>
              <RouterLink v-if="auth.hasRole('admin')" :to="{ name: 'gestion-coachs' }" class="shortcut">
                <Dumbbell /> Gérer les coachs
              </RouterLink>
            </div>
          </div>

          <div class="card">
            <h3><KeyRound class="h-icon" /> Mes droits</h3>
            <div v-if="auth.droits.length" class="chip-group">
              <span v-for="d in auth.droits" :key="d" class="badge">{{ d }}</span>
            </div>
            <p v-else class="muted text-sm mb-0">Aucun droit particulier.</p>
          </div>
        </aside>
      </div>
    </template>
  </div>
</template>

<style scoped>
.stats { margin-bottom: 32px; }

.dash-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
  gap: 24px;
  align-items: start;
}

@media (max-width: 1100px) {
  .dash-grid { grid-template-columns: 1fr; }
}

.block-head { margin-bottom: 14px; }
.block-title { font-size: 1.2rem; margin: 0; }

.empty {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.shortcuts { display: flex; flex-direction: column; gap: 6px; }

.shortcut {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 10px;
  background: var(--bg-soft);
  border: 1px solid var(--border);
  font-weight: 500;
  font-size: 0.92rem;
  transition: border-color 0.15s, color 0.15s;
}

.shortcut svg { width: 18px; height: 18px; color: var(--primary); }
.shortcut:hover { border-color: var(--primary); color: var(--primary); }

.h-icon {
  display: inline-block;
  width: 18px;
  height: 18px;
  vertical-align: -3px;
  margin-right: 4px;
  color: var(--primary);
}

.pending {
  display: flex;
  gap: 20px;
  align-items: flex-start;
  border-color: rgba(251, 191, 36, 0.35);
  background: linear-gradient(135deg, var(--warning-soft), var(--surface) 60%);
}

.pending-icon { width: 32px; height: 32px; color: var(--warning); flex-shrink: 0; }
</style>
