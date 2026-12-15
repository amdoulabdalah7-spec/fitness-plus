<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { CalendarPlus, CircleCheck, KeyRound, Pencil, Trash2, UserCheck, X } from 'lucide-vue-next'
import AsyncState from '@/components/ui/AsyncState.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import AdherentForm from '@/components/forms/AdherentForm.vue'
import AccesPanel from '@/components/forms/AccesPanel.vue'
import { adherentsApi, coachsApi, participationsApi, seancesApi } from '@/api'
import { useInscriptions } from '@/composables/useInscriptions'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import {
  formatDate,
  formatDateLong,
  formatHeure,
  fullName,
  initials,
  isUpcoming,
  seanceDebut,
  sexeLabel,
  sortByDate,
} from '@/utils/format'

const props = defineProps({ id: { type: Number, required: true } })

const auth = useAuthStore()
const ui = useUiStore()
const router = useRouter()

const adherent = ref(null)
const seances = ref([])
const coachs = ref([])
const loading = ref(true)
const error = ref(null)
const inscriptions = useInscriptions()

async function load() {
  loading.value = true
  error.value = null
  try {
    const [a, s, c] = await Promise.all([
      adherentsApi.get(props.id),
      seancesApi.list(),
      coachsApi.list(),
      inscriptions.load(props.id),
    ])
    adherent.value = a
    seances.value = s
    coachs.value = c
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}
onMounted(load)

const coachById = computed(() => new Map(coachs.value.map((c) => [c.id_coach, c])))
const participations = computed(() =>
  sortByDate(seances.value.filter((s) => inscriptions.isInscrit(s.id_seance))).reverse(),
)
const seancesDisponibles = computed(() =>
  sortByDate(seances.value.filter((s) => isUpcoming(s) && !inscriptions.isInscrit(s.id_seance))),
)
const estPresent = (s) => inscriptions.estPresent(s.id_seance)
const enCoursSeance = (s) => {
  const debut = seanceDebut(s)
  if (!debut) return false
  const fin = new Date(debut)
  const [h, m] = String(s.heure_fin).split(':').map(Number)
  fin.setHours(h, m, 0, 0)
  const now = new Date()
  return now >= debut && now <= fin
}

const titreSeance = (s) => coachById.value.get(s.id_coach)?.specialite || 'Séance'

// ----- Modifier la fiche -----
const editOpen = ref(false)
const accesOpen = ref(false)
const saving = ref(false)

async function save(payload) {
  saving.value = true
  try {
    await adherentsApi.update(props.id, payload)
    ui.toast('Fiche mise à jour')
    editOpen.value = false
    adherent.value = await adherentsApi.get(props.id)
  } catch (err) {
    ui.toast(err.message, 'error')
  } finally {
    saving.value = false
  }
}

async function onAccesDone() {
  accesOpen.value = false
  adherent.value = await adherentsApi.get(props.id)
}

async function remove() {
  const ok = await ui.confirm({
    title: `Supprimer ${fullName(adherent.value)} ?`,
    message: 'La fiche et toutes ses inscriptions seront définitivement supprimées.',
    confirmText: 'Supprimer',
    danger: true,
  })
  if (!ok) return
  try {
    await adherentsApi.remove(props.id)
    ui.toast('Adhérent supprimé', 'info')
    router.push({ name: 'adherents' })
  } catch (err) {
    ui.toast(err.message, 'error')
  }
}

// ----- Inscriptions -----
const seanceAInscrire = ref('')
const busy = ref(false)

async function inscrire() {
  if (!seanceAInscrire.value) return
  busy.value = true
  try {
    await participationsApi.inscrire(Number(seanceAInscrire.value), props.id)
    inscriptions.setInscrit(Number(seanceAInscrire.value), true)
    seanceAInscrire.value = ''
    ui.toast('Adhérent inscrit à la séance')
  } catch (err) {
    ui.toast(err.message, 'error')
  } finally {
    busy.value = false
  }
}

async function annuler(s) {
  const ok = await ui.confirm({ title: 'Annuler cette inscription ?', confirmText: 'Annuler l’inscription', danger: true })
  if (!ok) return
  try {
    await participationsApi.annuler(props.id, s.id_seance)
    inscriptions.setInscrit(s.id_seance, false)
    ui.toast('Inscription annulée', 'info')
  } catch (err) {
    ui.toast(err.message, 'error')
  }
}

async function marquerPresent(s) {
  try {
    await participationsApi.marquerPresent(props.id, s.id_seance)
    inscriptions.setPresent(s.id_seance)
    ui.toast('Présence enregistrée')
  } catch (err) {
    ui.toast(err.message, 'error')
  }
}
</script>

<template>
  <div>
    <AsyncState :loading="loading" :error="error" @retry="load">
      <template v-if="adherent">
        <!-- En-tête -->
        <div class="card head">
          <div class="avatar avatar-lg">{{ initials(adherent) }}</div>
          <div class="head-info">
            <h1 class="mb-0">{{ fullName(adherent) }}</h1>
            <div class="row" style="margin-top: 8px">
              <span class="badge">N° {{ adherent.id_adherent }}</span>
              <span v-if="adherent.id_compte" class="badge badge-success">Accès en ligne actif</span>
              <span v-else class="badge badge-warning">Pas d’accès en ligne</span>
            </div>
          </div>
          <div class="row head-actions">
            <button v-if="auth.hasRole('admin') && !adherent.id_compte" class="btn btn-outline btn-sm" @click="accesOpen = true">
              <KeyRound /> Donner un accès
            </button>
            <button class="btn btn-outline btn-sm" @click="editOpen = true"><Pencil /> Modifier</button>
            <button v-if="auth.can('adherent.supprimer')" class="btn btn-danger btn-sm" @click="remove"><Trash2 /> Supprimer</button>
          </div>
        </div>

        <div class="detail-grid">
          <!-- Infos -->
          <div class="card">
            <h3>Informations</h3>
            <dl class="dl">
              <dt>Date de naissance</dt>
              <dd>{{ formatDate(adherent.date_naissance) }}</dd>
              <dt>Sexe</dt>
              <dd>{{ sexeLabel(adherent.sexe) }}</dd>
              <dt>Téléphone</dt>
              <dd>{{ adherent.telephone || '—' }}</dd>
              <dt>Adresse</dt>
              <dd>{{ adherent.adresse || '—' }}</dd>
              <dt>N° de contrat</dt>
              <dd>{{ adherent.contrat ?? '—' }}</dd>
              <dt>Abonnement</dt>
              <dd>{{ adherent.id_abonnement ? `#${adherent.id_abonnement}` : '—' }}</dd>
              <template v-if="adherent.poids || adherent.imc">
                <dt>Poids / IMC</dt>
                <dd>{{ adherent.poids ?? '—' }} kg · {{ adherent.imc ?? '—' }}</dd>
              </template>
              <dt>Créé le</dt>
              <dd>{{ formatDate(adherent.date_creation) }}</dd>
            </dl>
          </div>

          <!-- Séances -->
          <div class="card">
            <div class="row-between" style="margin-bottom: 16px">
              <h3 class="mb-0">Séances ({{ participations.length }})</h3>
            </div>

            <form class="inscrire" @submit.prevent="inscrire">
              <select v-model="seanceAInscrire" class="select" aria-label="Séance à inscrire">
                <option value="">Inscrire à une séance…</option>
                <option v-for="s in seancesDisponibles" :key="s.id_seance" :value="s.id_seance">
                  {{ formatDateLong(s.date_seance) }} · {{ formatHeure(s.heure_debut) }} · {{ titreSeance(s) }}
                </option>
              </select>
              <button class="btn btn-primary" :disabled="!seanceAInscrire || busy"><CalendarPlus /> Inscrire</button>
            </form>

            <ul v-if="participations.length" class="part-list">
              <li v-for="s in participations" :key="s.id_seance" class="part">
                <div>
                  <div class="fw-600">{{ titreSeance(s) }}</div>
                  <div class="text-sm muted cap">{{ formatDateLong(s.date_seance) }} · {{ formatHeure(s.heure_debut) }} – {{ formatHeure(s.heure_fin) }}</div>
                </div>
                <div class="row">
                  <span v-if="estPresent(s)" class="badge badge-primary"><CircleCheck /> Présent</span>
                  <span v-else-if="isUpcoming(s)" class="badge badge-info">À venir</span>
                  <span v-else-if="!enCoursSeance(s)" class="badge badge-warning">Absent</span>
                  <button
                    v-if="!estPresent(s) && enCoursSeance(s) && auth.can('presence.enregistrer')"
                    class="btn btn-success btn-sm"
                    @click="marquerPresent(s)"
                  >
                    <UserCheck /> Présent
                  </button>
                  <button v-if="isUpcoming(s)" class="btn btn-ghost btn-icon btn-sm" title="Annuler l’inscription" @click="annuler(s)">
                    <X />
                  </button>
                </div>
              </li>
            </ul>
            <p v-else class="muted text-sm mb-0">Aucune inscription pour le moment.</p>
          </div>
        </div>
      </template>
    </AsyncState>

    <BaseModal :open="editOpen" title="Modifier la fiche" width="640px" @close="editOpen = false">
      <AdherentForm v-if="editOpen && adherent" :initial="adherent" :loading="saving" @submit="save" @cancel="editOpen = false" />
    </BaseModal>

    <BaseModal :open="accesOpen" title="Accès en ligne" width="500px" @close="accesOpen = false">
      <AccesPanel v-if="accesOpen" type="adherent" :id="props.id" @done="onAccesDone" @cancel="accesOpen = false" />
    </BaseModal>
  </div>
</template>

<style scoped>
.head {
  display: flex;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
  margin-bottom: 24px;
}

.head h1 { font-size: 1.6rem; }
.head-info { flex: 1; min-width: 200px; }

.detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr);
  gap: 24px;
  align-items: start;
}

@media (max-width: 1000px) {
  .detail-grid { grid-template-columns: 1fr; }
}

.dl {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 12px 20px;
  margin: 0;
  font-size: 0.92rem;
}

.dl dt { color: var(--muted); }
.dl dd { margin: 0; font-weight: 500; text-align: right; }

.inscrire {
  display: flex;
  gap: 10px;
  margin-bottom: 18px;
}

.inscrire .select { flex: 1; min-width: 0; }

@media (max-width: 560px) {
  .inscrire { flex-direction: column; }
}

.part-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.part {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  padding: 12px 14px;
  border-radius: 10px;
  background: var(--bg-soft);
  border: 1px solid var(--border);
}

.cap::first-letter { text-transform: uppercase; }
</style>
