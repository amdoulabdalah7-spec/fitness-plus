<script setup>
import { reactive, ref } from 'vue'
import { CircleAlert } from 'lucide-vue-next'
import { SEXES, toInputDate } from '@/utils/format'

const props = defineProps({
  initial: { type: Object, default: () => ({}) },
  loading: { type: Boolean, default: false },
  showContrat: { type: Boolean, default: true },
  submitText: { type: String, default: 'Enregistrer' },
})
const emit = defineEmits(['submit', 'cancel'])

const form = reactive({
  nom: props.initial.nom ?? '',
  prenom: props.initial.prenom ?? '',
  date_naissance: toInputDate(props.initial.date_naissance),
  adresse: props.initial.adresse ?? '',
  telephone: props.initial.telephone ?? '',
  sexe: props.initial.sexe ?? '',
  contrat: props.initial.contrat ?? 1,
})
const error = ref('')

function onSubmit() {
  error.value = ''
  if (!form.nom.trim() || !form.prenom.trim() || !form.date_naissance || !form.adresse.trim()) {
    error.value = 'Nom, prénom, date de naissance et adresse sont obligatoires.'
    return
  }
  if (form.telephone && !/^[0-9+ .-]{6,20}$/.test(form.telephone)) {
    error.value = 'Numéro de téléphone invalide.'
    return
  }
  emit('submit', {
    nom: form.nom.trim(),
    prenom: form.prenom.trim(),
    date_naissance: form.date_naissance,
    adresse: form.adresse.trim(),
    telephone: form.telephone.trim() || null,
    sexe: form.sexe === '' ? null : Number(form.sexe),
    contrat: Number(form.contrat) || 1,
  })
}
</script>

<template>
  <form novalidate @submit.prevent="onSubmit">
    <div v-if="error" class="alert alert-error" style="margin-bottom: 16px"><CircleAlert /> {{ error }}</div>
    <div class="form-grid">
      <div class="field">
        <label for="af-prenom">Prénom <span class="req">*</span></label>
        <input id="af-prenom" v-model="form.prenom" class="input" autocomplete="given-name" />
      </div>
      <div class="field">
        <label for="af-nom">Nom <span class="req">*</span></label>
        <input id="af-nom" v-model="form.nom" class="input" autocomplete="family-name" />
      </div>
      <div class="field">
        <label for="af-naissance">Date de naissance <span class="req">*</span></label>
        <input id="af-naissance" v-model="form.date_naissance" type="date" class="input" />
      </div>
      <div class="field">
        <label for="af-sexe">Sexe</label>
        <select id="af-sexe" v-model="form.sexe" class="select">
          <option value="">Non renseigné</option>
          <option v-for="s in SEXES" :key="s.value" :value="s.value">{{ s.label }}</option>
        </select>
      </div>
      <div class="field full">
        <label for="af-adresse">Adresse <span class="req">*</span></label>
        <input id="af-adresse" v-model="form.adresse" class="input" autocomplete="street-address" />
      </div>
      <div class="field">
        <label for="af-tel">Téléphone</label>
        <input id="af-tel" v-model="form.telephone" type="tel" class="input" autocomplete="tel" placeholder="06 12 34 56 78" />
      </div>
      <div v-if="showContrat" class="field">
        <label for="af-contrat">N° de contrat <span class="req">*</span></label>
        <input id="af-contrat" v-model.number="form.contrat" type="number" min="1" class="input" />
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
