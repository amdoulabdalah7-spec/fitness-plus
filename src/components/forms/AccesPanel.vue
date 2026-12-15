<script setup>
import { onMounted, ref } from 'vue'
import { Link2 } from 'lucide-vue-next'
import AccesForm from './AccesForm.vue'
import { authApi } from '@/api'
import { useUiStore } from '@/stores/ui'

/**
 * Donne un accès en ligne à une fiche adhérent ou coach (admin) :
 *  - « Compte existant » : relie un compte déjà créé (ex. via /inscription) -> PUT /auth/lier/:type/:id
 *  - « Nouveau compte »  : crée le compte et le relie                     -> POST /auth/register/:type/:id
 */
const props = defineProps({
  type: { type: String, required: true, validator: (v) => ['adherent', 'coach'].includes(v) },
  id: { type: Number, required: true },
})
const emit = defineEmits(['done', 'cancel'])
const ui = useUiStore()

const mode = ref('existant')
const comptes = ref([])
const loadingComptes = ref(true)
const idCompte = ref('')
const saving = ref(false)

onMounted(async () => {
  try {
    comptes.value = await authApi.comptesNonLies()
  } catch (err) {
    ui.toast(err.message, 'error')
  } finally {
    loadingComptes.value = false
    if (!comptes.value.length) mode.value = 'nouveau'
  }
})

async function lier() {
  if (!idCompte.value) return
  saving.value = true
  try {
    const res =
      props.type === 'adherent'
        ? await authApi.lierAdherent(props.id, Number(idCompte.value))
        : await authApi.lierCoach(props.id, Number(idCompte.value))
    ui.toast(`Compte ${res.email} relié à la fiche`)
    emit('done')
  } catch (err) {
    ui.toast(err.message, 'error')
  } finally {
    saving.value = false
  }
}

async function creer({ email, password }) {
  saving.value = true
  try {
    if (props.type === 'adherent') await authApi.createAccesAdherent(props.id, email, password)
    else await authApi.createAccesCoach(props.id, email, password)
    ui.toast(`Accès créé pour ${email}`)
    emit('done')
  } catch (err) {
    ui.toast(err.message, 'error')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <div class="chip-group" style="margin-bottom: 20px">
      <button type="button" class="chip" :class="{ active: mode === 'existant' }" @click="mode = 'existant'">
        Compte existant ({{ loadingComptes ? '…' : comptes.length }})
      </button>
      <button type="button" class="chip" :class="{ active: mode === 'nouveau' }" @click="mode = 'nouveau'">Nouveau compte</button>
    </div>

    <form v-if="mode === 'existant'" novalidate @submit.prevent="lier">
      <div v-if="loadingComptes" class="row"><span class="spinner spinner-sm" /> <span class="muted text-sm">Chargement des comptes…</span></div>
      <template v-else-if="comptes.length">
        <p class="muted text-sm">Comptes créés (par exemple via la page d’inscription) qui ne sont encore reliés à aucune fiche.</p>
        <div class="field">
          <label for="acc-compte">Compte à relier</label>
          <select id="acc-compte" v-model="idCompte" class="select">
            <option value="" disabled>Choisir un compte</option>
            <option v-for="c in comptes" :key="c.id_compte" :value="c.id_compte">{{ c.email }} (n° {{ c.id_compte }})</option>
          </select>
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-ghost" @click="emit('cancel')">Annuler</button>
          <button type="submit" class="btn btn-primary" :disabled="!idCompte || saving">
            <span v-if="saving" class="spinner spinner-sm" />
            <Link2 v-else /> Relier le compte
          </button>
        </div>
      </template>
      <p v-else class="muted text-sm">Aucun compte libre. Crée un nouveau compte pour cette fiche.</p>
    </form>

    <AccesForm v-else :loading="saving" @submit="creer" @cancel="emit('cancel')" />
  </div>
</template>
