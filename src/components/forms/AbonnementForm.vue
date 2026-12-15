<script setup>
import { reactive, ref } from 'vue'
import { CircleAlert } from 'lucide-vue-next'

defineProps({ loading: { type: Boolean, default: false } })
const emit = defineEmits(['submit', 'cancel'])

const form = reactive({ nom: '', duree_mois: 12, tarif: '' })
const error = ref('')

function onSubmit() {
  error.value = ''
  if (!form.nom.trim()) return (error.value = 'Le nom est obligatoire.')
  if (!(Number(form.duree_mois) > 0)) return (error.value = 'La durée doit être positive.')
  if (!(Number(form.tarif) > 0)) return (error.value = 'Le tarif doit être supérieur à zéro.')
  emit('submit', { nom: form.nom.trim(), duree_mois: Number(form.duree_mois), tarif: Number(form.tarif) })
}
</script>

<template>
  <form novalidate @submit.prevent="onSubmit">
    <div v-if="error" class="alert alert-error" style="margin-bottom: 16px"><CircleAlert /> {{ error }}</div>
    <div class="form-grid">
      <div class="field full">
        <label for="abf-nom">Nom de la formule <span class="req">*</span></label>
        <input id="abf-nom" v-model="form.nom" class="input" placeholder="Premium annuel" />
      </div>
      <div class="field">
        <label for="abf-duree">Durée (mois) <span class="req">*</span></label>
        <input id="abf-duree" v-model.number="form.duree_mois" type="number" min="1" class="input" />
      </div>
      <div class="field">
        <label for="abf-tarif">Tarif total (€) <span class="req">*</span></label>
        <input id="abf-tarif" v-model.number="form.tarif" type="number" min="0" step="0.01" class="input" />
      </div>
    </div>
    <div class="form-actions">
      <button type="button" class="btn btn-ghost" @click="emit('cancel')">Annuler</button>
      <button type="submit" class="btn btn-primary" :disabled="loading">
        <span v-if="loading" class="spinner spinner-sm" /> Créer l’abonnement
      </button>
    </div>
  </form>
</template>
