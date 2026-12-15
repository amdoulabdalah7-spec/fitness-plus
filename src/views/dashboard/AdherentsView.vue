<script setup>
import { computed, ref } from 'vue'
import { Eye, KeyRound, Search, Trash2, UserPlus } from 'lucide-vue-next'
import PageHeader from '@/components/ui/PageHeader.vue'
import AsyncState from '@/components/ui/AsyncState.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import AdherentForm from '@/components/forms/AdherentForm.vue'
import AccesPanel from '@/components/forms/AccesPanel.vue'
import { adherentsApi } from '@/api'
import { useAsync } from '@/composables/useAsync'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { formatDate, fullName, initials } from '@/utils/format'

const auth = useAuthStore()
const ui = useUiStore()
const isAdmin = computed(() => auth.hasRole('admin'))

const { data: adherents, loading, error, run } = useAsync(() => adherentsApi.list(), { initial: [] })

const recherche = ref('')
const filtreAcces = ref('tous')

const filtres = computed(() => {
  const q = recherche.value.trim().toLowerCase()
  return adherents.value.filter((a) => {
    if (filtreAcces.value === 'avec' && !a.id_compte) return false
    if (filtreAcces.value === 'sans' && a.id_compte) return false
    if (!q) return true
    return fullName(a).toLowerCase().includes(q) || (a.telephone || '').includes(q) || String(a.id_adherent) === q
  })
})

// ----- Création (admin) -----
const createOpen = ref(false)
const saving = ref(false)

async function create(payload) {
  saving.value = true
  try {
    await adherentsApi.create(payload)
    ui.toast(`${payload.prenom} ${payload.nom} a été ajouté`)
    createOpen.value = false
    run()
  } catch (err) {
    ui.toast(err.message, 'error')
  } finally {
    saving.value = false
  }
}

// ----- Accès en ligne (admin) : relier un compte existant ou en créer un -----
const accesFor = ref(null)

function onAccesDone() {
  accesFor.value = null
  run()
}

// ----- Suppression (admin) -----
async function remove(a) {
  const ok = await ui.confirm({
    title: `Supprimer ${fullName(a)} ?`,
    message: 'La fiche et toutes ses inscriptions seront définitivement supprimées.',
    confirmText: 'Supprimer',
    danger: true,
  })
  if (!ok) return
  try {
    await adherentsApi.remove(a.id_adherent)
    ui.toast('Adhérent supprimé', 'info')
    run()
  } catch (err) {
    ui.toast(err.message, 'error')
  }
}
</script>

<template>
  <div>
    <PageHeader title="Adhérents" :subtitle="`${adherents.length} membre${adherents.length > 1 ? 's' : ''} inscrit${adherents.length > 1 ? 's' : ''}`">
      <template v-if="isAdmin" #actions>
        <button class="btn btn-primary" @click="createOpen = true"><UserPlus /> Nouvel adhérent</button>
      </template>
    </PageHeader>

    <div class="toolbar">
      <div class="input-icon search">
        <Search />
        <input v-model="recherche" class="input" placeholder="Rechercher par nom, téléphone ou n°…" />
      </div>
      <div class="chip-group">
        <button class="chip" :class="{ active: filtreAcces === 'tous' }" @click="filtreAcces = 'tous'">Tous</button>
        <button class="chip" :class="{ active: filtreAcces === 'avec' }" @click="filtreAcces = 'avec'">Avec accès</button>
        <button class="chip" :class="{ active: filtreAcces === 'sans' }" @click="filtreAcces = 'sans'">Sans accès</button>
      </div>
    </div>

    <AsyncState :loading="loading" :error="error" :empty="!filtres.length" empty-title="Aucun adhérent trouvé" @retry="run">
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>Adhérent</th>
              <th>Téléphone</th>
              <th>Naissance</th>
              <th>Contrat</th>
              <th>Accès en ligne</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr v-for="a in filtres" :key="a.id_adherent">
              <td>
                <RouterLink :to="{ name: 'adherent-detail', params: { id: a.id_adherent } }" class="person">
                  <span class="avatar">{{ initials(a) }}</span>
                  <span>
                    <span class="fw-600">{{ fullName(a) }}</span>
                    <span class="text-xs muted d-block">N° {{ a.id_adherent }}</span>
                  </span>
                </RouterLink>
              </td>
              <td>{{ a.telephone || '—' }}</td>
              <td>{{ formatDate(a.date_naissance) }}</td>
              <td>{{ a.contrat ?? '—' }}</td>
              <td>
                <span v-if="a.id_compte" class="badge badge-success">Actif</span>
                <span v-else class="badge">Aucun</span>
              </td>
              <td>
                <div class="actions">
                  <button v-if="isAdmin && !a.id_compte" class="btn btn-ghost btn-icon btn-sm" title="Créer l’accès" @click="accesFor = a">
                    <KeyRound />
                  </button>
                  <RouterLink :to="{ name: 'adherent-detail', params: { id: a.id_adherent } }" class="btn btn-ghost btn-icon btn-sm" title="Voir la fiche">
                    <Eye />
                  </RouterLink>
                  <button v-if="isAdmin" class="btn btn-danger btn-icon btn-sm" title="Supprimer" @click="remove(a)">
                    <Trash2 />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </AsyncState>

    <BaseModal :open="createOpen" title="Nouvel adhérent" subtitle="Crée la fiche ; l’accès en ligne pourra être ajouté ensuite." width="640px" @close="createOpen = false">
      <AdherentForm v-if="createOpen" :loading="saving" submit-text="Créer l’adhérent" @submit="create" @cancel="createOpen = false" />
    </BaseModal>

    <BaseModal :open="!!accesFor" title="Accès en ligne" :subtitle="accesFor ? `Pour ${fullName(accesFor)}` : ''" width="500px" @close="accesFor = null">
      <AccesPanel v-if="accesFor" type="adherent" :id="accesFor.id_adherent" @done="onAccesDone" @cancel="accesFor = null" />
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

.search { flex: 1; max-width: 420px; min-width: 220px; }

.person {
  display: flex;
  align-items: center;
  gap: 12px;
}

.person:hover .fw-600 { color: var(--primary); }
.d-block { display: block; }
</style>
