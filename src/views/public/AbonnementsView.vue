<script setup>
import { computed } from 'vue'
import PageHeader from '@/components/ui/PageHeader.vue'
import AsyncState from '@/components/ui/AsyncState.vue'
import AbonnementCard from '@/components/AbonnementCard.vue'
import { abonnementsApi } from '@/api'
import { useAsync } from '@/composables/useAsync'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const { data, loading, error, run } = useAsync(() => abonnementsApi.list(), { initial: [] })

const tries = computed(() => [...data.value].sort((a, b) => Number(a.duree_mois) - Number(b.duree_mois)))
const best = computed(() =>
  data.value.length ? data.value.reduce((m, a) => (a.tarif / a.duree_mois < m.tarif / m.duree_mois ? a : m)) : null,
)
</script>

<template>
  <div class="container section" style="padding-top: 20px">
    <PageHeader eyebrow="Tarifs" title="Nos abonnements" subtitle="Des formules simples, sans frais cachés." />

    <AsyncState :loading="loading" :error="error" :empty="!tries.length" empty-title="Aucune formule disponible" @retry="run">
      <div class="grid grid-3">
        <AbonnementCard v-for="a in tries" :key="a.id_abonnement ?? a.nom" :abonnement="a" :featured="a === best">
          <template #actions>
            <RouterLink
              :to="auth.isAuthenticated ? { name: 'dashboard' } : { name: 'register' }"
              class="btn btn-block"
              :class="a === best ? 'btn-primary' : 'btn-outline'"
            >
              {{ auth.isAuthenticated ? 'Mon espace' : 'Je m’inscris' }}
            </RouterLink>
          </template>
        </AbonnementCard>
      </div>
    </AsyncState>
  </div>
</template>
