<script setup>
import { ref } from 'vue'
import { KeyRound, Pencil, Plus, Trash2 } from 'lucide-vue-next'
import PageHeader from '@/components/ui/PageHeader.vue'
import AsyncState from '@/components/ui/AsyncState.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import CoachForm from '@/components/forms/CoachForm.vue'
import AccesPanel from '@/components/forms/AccesPanel.vue'
import { coachsApi } from '@/api'
import { useAsync } from '@/composables/useAsync'
import { useUiStore } from '@/stores/ui'
import { fullName, initials } from '@/utils/format'

const ui = useUiStore()
const { data: coachs, loading, error, run } = useAsync(() => coachsApi.list(), { initial: [] })

const formOpen = ref(false)
const editing = ref(null) // coach en cours de modification (null = création)
const accesFor = ref(null)
const saving = ref(false)

function openCreate() {
  editing.value = null
  formOpen.value = true
}

function openEdit(c) {
  editing.value = c
  formOpen.value = true
}

async function save(payload) {
  saving.value = true
  try {
    if (editing.value) {
      await coachsApi.update(editing.value.id_coach, payload)
      ui.toast('Coach mis à jour')
    } else {
      await coachsApi.create(payload)
      ui.toast('Coach ajouté')
    }
    formOpen.value = false
    run()
  } catch (err) {
    ui.toast(err.message, 'error')
  } finally {
    saving.value = false
  }
}

function onAccesDone() {
  accesFor.value = null
  run()
}

async function remove(c) {
  const ok = await ui.confirm({
    title: `Supprimer ${fullName(c)} ?`,
    message: 'Cette action est définitive. Les séances de ce coach peuvent empêcher la suppression.',
    confirmText: 'Supprimer',
    danger: true,
  })
  if (!ok) return
  try {
    await coachsApi.remove(c.id_coach)
    ui.toast('Coach supprimé', 'info')
    run()
  } catch (err) {
    ui.toast(err.message, 'error')
  }
}
</script>

<template>
  <div>
    <PageHeader title="Coachs" :subtitle="`${coachs.length} coach${coachs.length > 1 ? 's' : ''} dans l’équipe`">
      <template #actions>
        <button class="btn btn-primary" @click="openCreate"><Plus /> Nouveau coach</button>
      </template>
    </PageHeader>

    <AsyncState :loading="loading" :error="error" :empty="!coachs.length" empty-title="Aucun coach" @retry="run">
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>Coach</th>
              <th>Spécialité</th>
              <th>Téléphone</th>
              <th>Accès en ligne</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in coachs" :key="c.id_coach">
              <td>
                <div class="row">
                  <span class="avatar avatar-accent">{{ initials(c) }}</span>
                  <span class="fw-600">{{ fullName(c) }}</span>
                </div>
              </td>
              <td><span class="badge badge-primary">{{ c.specialite }}</span></td>
              <td>{{ c.telephone || '—' }}</td>
              <td>
                <span v-if="c.id_compte" class="badge badge-success">Actif</span>
                <span v-else class="badge">Aucun</span>
              </td>
              <td>
                <div class="actions">
                  <button v-if="!c.id_compte" class="btn btn-ghost btn-icon btn-sm" title="Créer l’accès" @click="accesFor = c"><KeyRound /></button>
                  <button class="btn btn-ghost btn-icon btn-sm" title="Modifier" @click="openEdit(c)"><Pencil /></button>
                  <button class="btn btn-danger btn-icon btn-sm" title="Supprimer" @click="remove(c)"><Trash2 /></button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </AsyncState>

    <BaseModal :open="formOpen" :title="editing ? 'Modifier le coach' : 'Nouveau coach'" @close="formOpen = false">
      <CoachForm
        v-if="formOpen"
        :key="editing?.id_coach ?? 'new'"
        :initial="editing || {}"
        :loading="saving"
        :submit-text="editing ? 'Enregistrer' : 'Ajouter le coach'"
        @submit="save"
        @cancel="formOpen = false"
      />
    </BaseModal>

    <BaseModal :open="!!accesFor" title="Accès en ligne coach" :subtitle="accesFor ? `Pour ${fullName(accesFor)}` : ''" width="500px" @close="accesFor = null">
      <AccesPanel v-if="accesFor" type="coach" :id="accesFor.id_coach" @done="onAccesDone" @cancel="accesFor = null" />
    </BaseModal>
  </div>
</template>
