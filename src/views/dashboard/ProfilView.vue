<script setup>
import { computed, ref } from 'vue'
import { Cake, IdCard, Mail, MapPin, Pencil, Phone, ShieldCheck, Sparkles, UserRound } from 'lucide-vue-next'
import PageHeader from '@/components/ui/PageHeader.vue'
import AsyncState from '@/components/ui/AsyncState.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import AdherentForm from '@/components/forms/AdherentForm.vue'
import { adherentsApi, coachsApi } from '@/api'
import { useAsync } from '@/composables/useAsync'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { formatDate, fullName, initials, roleLabel, sexeLabel } from '@/utils/format'

const auth = useAuthStore()
const ui = useUiStore()

// Charge la fiche liée au compte : adhérent (modifiable) ou coach (lecture seule)
const { data: fiche, loading, error, run } = useAsync(async () => {
  if (auth.user?.id_adherent) return { type: 'adherent', ...(await adherentsApi.get(auth.user.id_adherent)) }
  if (auth.user?.id_coach) return { type: 'coach', ...(await coachsApi.get(auth.user.id_coach)) }
  return null
})

const editOpen = ref(false)
const saving = ref(false)

async function save(payload) {
  saving.value = true
  try {
    // Un adhérent ne modifie pas son n° de contrat : on renvoie la valeur existante
    await adherentsApi.update(auth.user.id_adherent, { ...payload, contrat: fiche.value.contrat })
    ui.toast('Profil mis à jour')
    editOpen.value = false
    await Promise.all([run(), auth.fetchMe()])
  } catch (err) {
    ui.toast(err.message, 'error')
  } finally {
    saving.value = false
  }
}

const infos = computed(() => {
  const f = fiche.value
  if (!f) return []
  if (f.type === 'coach') {
    return [
      { icon: Sparkles, label: 'Spécialité', value: f.specialite },
      { icon: Phone, label: 'Téléphone', value: f.telephone || '—' },
    ]
  }
  return [
    { icon: Cake, label: 'Date de naissance', value: formatDate(f.date_naissance) },
    { icon: UserRound, label: 'Sexe', value: sexeLabel(f.sexe) },
    { icon: Phone, label: 'Téléphone', value: f.telephone || '—' },
    { icon: MapPin, label: 'Adresse', value: f.adresse || '—' },
    { icon: IdCard, label: 'N° de contrat', value: f.contrat ?? '—' },
    { icon: ShieldCheck, label: 'Membre depuis', value: formatDate(f.date_creation) },
  ]
})
</script>

<template>
  <div>
    <PageHeader title="Mon profil" subtitle="Tes informations personnelles et ton compte.">
      <template v-if="fiche?.type === 'adherent'" #actions>
        <button class="btn btn-primary" @click="editOpen = true"><Pencil /> Modifier</button>
      </template>
    </PageHeader>

    <div class="profil-grid">
      <!-- Carte compte -->
      <div class="card account">
        <div class="avatar avatar-lg">{{ initials(auth.user) !== '?' ? initials(auth.user) : auth.user?.email?.[0]?.toUpperCase() }}</div>
        <h2 class="account-name">{{ auth.displayName }}</h2>
        <span class="badge badge-primary">{{ roleLabel(auth.role) }}</span>
        <hr class="divider" style="width: 100%" />
        <div class="account-line"><Mail /> {{ auth.user?.email }}</div>
        <div class="account-line"><IdCard /> Compte n° {{ auth.user?.id_compte }}</div>
      </div>

      <!-- Fiche -->
      <div>
        <AsyncState
          :loading="loading"
          :error="error"
          :empty="!fiche"
          empty-title="Aucune fiche liée"
          empty-text="Ce compte n’est relié à aucune fiche adhérent ou coach."
          @retry="run"
        >
          <div v-if="fiche" class="card">
            <div class="row-between" style="margin-bottom: 20px">
              <h3 class="mb-0">{{ fiche.type === 'coach' ? 'Fiche coach' : 'Fiche adhérent' }}</h3>
              <span class="muted text-sm">{{ fullName(fiche) }}</span>
            </div>
            <div class="infos">
              <div v-for="i in infos" :key="i.label" class="info">
                <div class="info-icon"><component :is="i.icon" /></div>
                <div>
                  <div class="text-xs muted">{{ i.label }}</div>
                  <div class="fw-600">{{ i.value }}</div>
                </div>
              </div>
            </div>
          </div>
        </AsyncState>
      </div>
    </div>

    <BaseModal :open="editOpen" title="Modifier mes informations" @close="editOpen = false">
      <AdherentForm v-if="editOpen && fiche" :initial="fiche" :show-contrat="false" :loading="saving" @submit="save" @cancel="editOpen = false" />
    </BaseModal>
  </div>
</template>

<style scoped>
.profil-grid {
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  gap: 24px;
  align-items: start;
}

@media (max-width: 900px) {
  .profil-grid { grid-template-columns: 1fr; }
}

.account {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 32px 24px;
  background:
    radial-gradient(ellipse at top, rgba(198, 244, 50, 0.12), transparent 65%),
    var(--surface);
}

.account-name { font-size: 1.3rem; margin: 14px 0 8px; }

.account-line {
  display: flex;
  align-items: center;
  gap: 10px;
  align-self: stretch;
  font-size: 0.9rem;
  color: var(--text-soft);
  padding: 6px 0;
  word-break: break-all;
}

.account-line svg { width: 17px; height: 17px; color: var(--muted); flex-shrink: 0; }

.infos {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr));
  gap: 14px;
}

.info {
  display: flex;
  gap: 14px;
  align-items: center;
  padding: 14px;
  border-radius: 12px;
  background: var(--bg-soft);
  border: 1px solid var(--border);
}

.info-icon {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  background: var(--primary-soft);
  color: var(--primary);
  flex-shrink: 0;
}

.info-icon svg { width: 18px; height: 18px; }
</style>
