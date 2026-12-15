<script setup>
import { computed, ref } from 'vue'
import { Plus } from 'lucide-vue-next'
import PageHeader from '@/components/ui/PageHeader.vue'
import AsyncState from '@/components/ui/AsyncState.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import AbonnementCard from '@/components/AbonnementCard.vue'
import AbonnementForm from '@/components/forms/AbonnementForm.vue'
import { abonnementsApi } from '@/api'
import { useAsync } from '@/composables/useAsync'
import { useUiStore } from '@/stores/ui'

const ui = useUiStore()
const { data: abonnements, loading, error, run } = useAsync(() => abonnementsApi.list(), { initial: [] })

const tries = computed(() => [...abonnements.value].sort((a, b) => Number(a.duree_mois) - Number(b.duree_mois)))
const best = computed(() =>
  abonnements.value.length ? abonnements.value.reduce((m, a) => (a.tarif / a.duree_mois < m.tarif / m.duree_mois ? a : m)) : null,
)

const createOpen = ref(false)
const saving = ref(false)

async function create(payload) {
  saving.value = true
  try {
    await abonnementsApi.create(payload)
    ui.toast(`Formule « ${payload.nom} » créée`)
    createOpen.value = false
    run()
  } catch (err) {
    ui.toast(err.message, 'error')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <PageHeader title="Abonnements" subtitle="Les formules proposées sur le site public.">
      <template #actions>
        <button class="btn btn-primary" @click="createOpen = true"><Plus /> Nouvelle formule</button>
      </template>
    </PageHeader>

    <AsyncState
      :loading="loading"
      :error="error"
      :empty="!tries.length"
      empty-title="Aucune formule"
      empty-text="Crée ta première formule d’abonnement."
      @retry="run"
    >
      <div class="grid grid-3">
        <AbonnementCard v-for="a in tries" :key="a.id_abonnement ?? a.nom" :abonnement="a" :featured="a === best" />
      </div>
    </AsyncState>

    <BaseModal :open="createOpen" title="Nouvelle formule" width="520px" @close="createOpen = false">
      <AbonnementForm v-if="createOpen" :loading="saving" @submit="create" @cancel="createOpen = false" />
    </BaseModal>
  </div>
</template>
