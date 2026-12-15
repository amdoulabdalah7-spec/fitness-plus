<script setup>
import { computed, ref } from 'vue'
import { CalendarPlus, CircleCheck, ClipboardList, UserCheck, UserPlus, X } from 'lucide-vue-next'
import PageHeader from '@/components/ui/PageHeader.vue'
import AsyncState from '@/components/ui/AsyncState.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import SeanceForm from '@/components/forms/SeanceForm.vue'
import { adherentsApi, coachsApi, participationsApi, seancesApi } from '@/api'
import { useAsync } from '@/composables/useAsync'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { formatDateLong, formatHeure, fullName, initials, isUpcoming, seanceDebut, sortByDate } from '@/utils/format'

const auth = useAuthStore()
const ui = useUiStore()
const isCoach = computed(() => auth.hasRole('coach'))
const monIdCoach = computed(() => auth.user?.id_coach ?? null)

const { data, loading, error, run } = useAsync(
  async () => {
    const [seances, coachs] = await Promise.all([seancesApi.list(), coachsApi.list()])
    return { seances, coachs }
  },
  { initial: { seances: [], coachs: [] } },
)

const coachById = computed(() => new Map(data.value.coachs.map((c) => [c.id_coach, c])))
const onglet = ref('avenir')
const mesSeancesSeulement = ref(isCoach.value)

const liste = computed(() => {
  let list = data.value.seances
  if (mesSeancesSeulement.value && monIdCoach.value) list = list.filter((s) => s.id_coach === monIdCoach.value)
  list = onglet.value === 'avenir' ? list.filter(isUpcoming) : list.filter((s) => !isUpcoming(s))
  const sorted = sortByDate(list)
  return onglet.value === 'avenir' ? sorted : sorted.reverse()
})

function enCours(s) {
  const debut = seanceDebut(s)
  if (!debut) return false
  const fin = new Date(debut)
  const [h, m] = String(s.heure_fin).split(':').map(Number)
  fin.setHours(h, m, 0, 0)
  const now = new Date()
  return now >= debut && now <= fin
}

// ----- Création -----
const createOpen = ref(false)
const saving = ref(false)

async function create(payload) {
  saving.value = true
  try {
    await seancesApi.create(payload)
    ui.toast('Séance créée')
    createOpen.value = false
    run()
  } catch (err) {
    ui.toast(err.message, 'error')
  } finally {
    saving.value = false
  }
}

// ----- Participants & présences -----
// GET /seances/:id/participants : la liste des inscrits en un seul appel.
// La liste complète des adhérents n'est chargée (une fois) que pour pouvoir
// en inscrire un nouveau sur une séance à venir.
const seanceSel = ref(null)
const adherents = ref(null)
const participants = ref([]) // [{ adherent, present }]
const partLoading = ref(false)
const partError = ref(null)
const adherentAInscrire = ref('')

async function ouvrirParticipants(s) {
  seanceSel.value = s
  partLoading.value = true
  partError.value = null
  participants.value = []
  try {
    const [inscrits, tous] = await Promise.all([
      seancesApi.participants(s.id_seance),
      isUpcoming(s) && !adherents.value ? adherentsApi.list() : adherents.value,
    ])
    adherents.value = tous
    participants.value = inscrits.map((p) => ({
      adherent: { id_adherent: p.id_adherent, nom: p.nom, prenom: p.prenom, telephone: p.telephone },
      present: Number(p.present) === 1,
    }))
  } catch (err) {
    partError.value = err.message
  } finally {
    partLoading.value = false
  }
}

const nonInscrits = computed(() => {
  if (!adherents.value) return []
  const ids = new Set(participants.value.map((p) => p.adherent.id_adherent))
  return adherents.value.filter((a) => !ids.has(a.id_adherent))
})

async function inscrire() {
  const id = Number(adherentAInscrire.value)
  if (!id) return
  try {
    await participationsApi.inscrire(seanceSel.value.id_seance, id)
    participants.value = [...participants.value, { adherent: adherents.value.find((a) => a.id_adherent === id), present: false }]
    adherentAInscrire.value = ''
    ui.toast('Adhérent inscrit')
  } catch (err) {
    ui.toast(err.message, 'error')
  }
}

async function desinscrire(p) {
  const ok = await ui.confirm({ title: `Désinscrire ${fullName(p.adherent)} ?`, confirmText: 'Désinscrire', danger: true })
  if (!ok) return
  try {
    await participationsApi.annuler(p.adherent.id_adherent, seanceSel.value.id_seance)
    participants.value = participants.value.filter((x) => x !== p)
    ui.toast('Inscription annulée', 'info')
  } catch (err) {
    ui.toast(err.message, 'error')
  }
}

async function marquerPresent(p) {
  try {
    await participationsApi.marquerPresent(p.adherent.id_adherent, seanceSel.value.id_seance)
    p.present = true
    participants.value = [...participants.value]
    ui.toast(`${fullName(p.adherent)} est présent(e)`)
  } catch (err) {
    ui.toast(err.message, 'error')
  }
}
</script>

<template>
  <div>
    <PageHeader title="Séances & présences" subtitle="Programme les séances et fais l’appel des participants.">
      <template v-if="auth.can('seance.creer')" #actions>
        <button class="btn btn-primary" @click="createOpen = true"><CalendarPlus /> Nouvelle séance</button>
      </template>
    </PageHeader>

    <div class="toolbar">
      <div class="chip-group">
        <button class="chip" :class="{ active: onglet === 'avenir' }" @click="onglet = 'avenir'">À venir</button>
        <button class="chip" :class="{ active: onglet === 'passees' }" @click="onglet = 'passees'">Passées</button>
      </div>
      <label v-if="monIdCoach" class="switch">
        <input v-model="mesSeancesSeulement" type="checkbox" />
        <span>Uniquement mes séances</span>
      </label>
    </div>

    <AsyncState :loading="loading" :error="error" :empty="!liste.length" empty-title="Aucune séance" @retry="run">
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Horaire</th>
              <th>Activité · Coach</th>
              <th>Places</th>
              <th>Salle</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in liste" :key="s.id_seance">
              <td class="cap">
                {{ formatDateLong(s.date_seance) }}
                <span v-if="enCours(s)" class="badge badge-success live">En cours</span>
              </td>
              <td>{{ formatHeure(s.heure_debut) }} – {{ formatHeure(s.heure_fin) }}</td>
              <td>
                <div class="fw-600">{{ coachById.get(s.id_coach)?.specialite || 'Séance' }}</div>
                <div class="text-xs muted">{{ fullName(coachById.get(s.id_coach)) || `Coach #${s.id_coach}` }}</div>
              </td>
              <td>{{ s.nb_max_participant }}</td>
              <td>{{ s.id_salle }}</td>
              <td>
                <div class="actions">
                  <button class="btn btn-outline btn-sm" @click="ouvrirParticipants(s)"><ClipboardList /> Participants</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </AsyncState>

    <!-- Création -->
    <BaseModal :open="createOpen" title="Nouvelle séance" width="620px" @close="createOpen = false">
      <SeanceForm
        v-if="createOpen"
        :coachs="data.coachs"
        :locked-coach-id="isCoach ? monIdCoach : null"
        :loading="saving"
        @submit="create"
        @cancel="createOpen = false"
      />
    </BaseModal>

    <!-- Participants -->
    <BaseModal
      :open="!!seanceSel"
      title="Participants"
      :subtitle="seanceSel ? `${formatDateLong(seanceSel.date_seance)} · ${formatHeure(seanceSel.heure_debut)} – ${formatHeure(seanceSel.heure_fin)}` : ''"
      width="620px"
      @close="seanceSel = null"
    >
      <template v-if="seanceSel">
        <div v-if="!enCours(seanceSel)" class="alert alert-info" style="margin-bottom: 16px">
          <CircleCheck />
          <span>La présence ne peut être enregistrée que pendant la séance.</span>
        </div>

        <AsyncState :loading="partLoading" :error="partError" @retry="ouvrirParticipants(seanceSel)">
          <form v-if="isUpcoming(seanceSel)" class="inscrire" @submit.prevent="inscrire">
            <select v-model="adherentAInscrire" class="select" aria-label="Adhérent à inscrire">
              <option value="">Ajouter un adhérent…</option>
              <option v-for="a in nonInscrits" :key="a.id_adherent" :value="a.id_adherent">{{ fullName(a) }}</option>
            </select>
            <button class="btn btn-primary" :disabled="!adherentAInscrire"><UserPlus /> Inscrire</button>
          </form>

          <div class="row-between" style="margin-bottom: 10px">
            <span class="fw-600">{{ participants.length }} / {{ seanceSel.nb_max_participant }} inscrits</span>
            <span class="text-sm muted">{{ participants.filter((p) => p.present).length }} présent(s)</span>
          </div>
          <div class="progress"><span :style="{ width: `${Math.min(100, (participants.length / seanceSel.nb_max_participant) * 100)}%` }" /></div>

          <ul v-if="participants.length" class="part-list">
            <li v-for="p in participants" :key="p.adherent.id_adherent" class="part">
              <div class="row">
                <span class="avatar">{{ initials(p.adherent) }}</span>
                <span class="fw-600">{{ fullName(p.adherent) }}</span>
              </div>
              <div class="row">
                <span v-if="p.present" class="badge badge-primary"><CircleCheck /> Présent</span>
                <button
                  v-else-if="enCours(seanceSel) && auth.can('presence.enregistrer')"
                  class="btn btn-success btn-sm"
                  @click="marquerPresent(p)"
                >
                  <UserCheck /> Marquer présent
                </button>
                <button v-if="isUpcoming(seanceSel)" class="btn btn-ghost btn-icon btn-sm" title="Désinscrire" @click="desinscrire(p)">
                  <X />
                </button>
              </div>
            </li>
          </ul>
          <p v-else class="muted text-sm mb-0" style="margin-top: 16px">Aucun inscrit pour cette séance.</p>
        </AsyncState>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 20px;
}

.switch {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  font-size: 0.9rem;
  color: var(--text-soft);
}

.switch input {
  accent-color: var(--primary);
  width: 18px;
  height: 18px;
}

.cap::first-letter { text-transform: uppercase; }
.live { margin-left: 8px; }

.inscrire { display: flex; gap: 10px; margin-bottom: 20px; }
.inscrire .select { flex: 1; min-width: 0; }

.progress {
  height: 6px;
  border-radius: 6px;
  background: var(--surface-3);
  overflow: hidden;
  margin-bottom: 16px;
}

.progress span {
  display: block;
  height: 100%;
  background: var(--primary);
  border-radius: 6px;
  transition: width 0.3s;
}

.part-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 380px;
  overflow-y: auto;
}

.part {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--bg-soft);
  border: 1px solid var(--border);
}
</style>
