<script setup>
import { reactive, ref } from 'vue'
import { CircleAlert } from 'lucide-vue-next'

const props = defineProps({
  initial: { type: Object, default: () => ({}) },
  loading: { type: Boolean, default: false },
  submitText: { type: String, default: 'Enregistrer' },
})
const emit = defineEmits(['submit', 'cancel'])

const form = reactive({
  nom: props.initial.nom ?? '',
  prenom: props.initial.prenom ?? '',
  specialite: props.initial.specialite ?? '',
  telephone: props.initial.telephone ?? '',
})
const error = ref('')

function onSubmit() {
  error.value = ''
  const data = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, String(v).trim()]))
  if (Object.values(data).some((v) => !v)) {
    error.value = 'Tous les champs sont obligatoires.'
    return
  }
  emit('submit', data)
}
</script>

<template>
  <form novalidate @submit.prevent="onSubmit">
    <div v-if="error" class="alert alert-error" style="margin-bottom: 16px"><CircleAlert /> {{ error }}</div>
    <div class="form-grid">
      <div class="field">
        <label for="cf-prenom">Prénom <span class="req">*</span></label>
        <input id="cf-prenom" v-model="form.prenom" class="input" />
      </div>
      <div class="field">
        <label for="cf-nom">Nom <span class="req">*</span></label>
        <input id="cf-nom" v-model="form.nom" class="input" />
      </div>
      <div class="field">
        <label for="cf-spe">Spécialité <span class="req">*</span></label>
        <input id="cf-spe" v-model="form.specialite" class="input" placeholder="Yoga, CrossFit, Boxe…" />
      </div>
      <div class="field">
        <label for="cf-tel">Téléphone <span class="req">*</span></label>
        <input id="cf-tel" v-model="form.telephone" type="tel" class="input" />
      </div>
    </div>
    <div class="form-actions">
      <button type="button" class="btn btn-ghost" @click="emit('cancel')">Annuler</button>
      <button type="submit" class="btn btn-primary" :disabled="loading">
        <span v-if="loading" class="spinner spinner-sm" /> {{ submitText }}
      </button>
    </div>
  </form>
</template>
