<script setup>
import { reactive, ref } from 'vue'
import { CircleAlert } from 'lucide-vue-next'
import { fullName, toInputDate } from '@/utils/format'

const props = defineProps({
  coachs: { type: Array, default: () => [] },
  lockedCoachId: { type: Number, default: null }, // un coach ne crée que ses propres séances
  loading: { type: Boolean, default: false },
})
const emit = defineEmits(['submit', 'cancel'])

const demain = new Date()
demain.setDate(demain.getDate() + 1)

const form = reactive({
  date_seance: toInputDate(demain),
  heure_debut: '18:00',
  heure_fin: '19:00',
  nb_max_participant: 15,
  id_coach: props.lockedCoachId ?? '',
  id_salle: 1,
})
const error = ref('')

function onSubmit() {
  error.value = ''
  if (!form.date_seance || !form.heure_debut || !form.heure_fin || !form.id_coach || !form.id_salle) {
    error.value = 'Tous les champs sont obligatoires.'
    return
  }
  if (form.heure_fin <= form.heure_debut) {
    error.value = 'L’heure de fin doit être après l’heure de début.'
    return
  }
  const debut = new Date(`${form.date_seance}T${form.heure_debut}`)
  if (debut <= new Date()) {
    error.value = 'La séance doit être programmée dans le futur.'
    return
  }
  if (Number(form.nb_max_participant) < 5) {
    error.value = 'La capacité minimale est de 5 participants.'
    return
  }
  emit('submit', {
    date_seance: form.date_seance,
    // le backend attend HH:MM:SS
    heure_debut: `${form.heure_debut}:00`,
    heure_fin: `${form.heure_fin}:00`,
    nb_max_participant: Number(form.nb_max_participant),
    id_coach: Number(form.id_coach),
    id_salle: Number(form.id_salle),
  })
}
</script>

<template>
  <form novalidate @submit.prevent="onSubmit">
    <div v-if="error" class="alert alert-error" style="margin-bottom: 16px"><CircleAlert /> {{ error }}</div>
    <div class="form-grid">
      <div class="field full">
        <label for="sf-date">Date <span class="req">*</span></label>
        <input id="sf-date" v-model="form.date_seance" type="date" class="input" :min="toInputDate(new Date())" />
      </div>
      <div class="field">
        <label for="sf-debut">Début <span class="req">*</span></label>
        <input id="sf-debut" v-model="form.heure_debut" type="time" class="input" />
      </div>
      <div class="field">
        <label for="sf-fin">Fin <span class="req">*</span></label>
        <input id="sf-fin" v-model="form.heure_fin" type="time" class="input" />
      </div>
      <div class="field">
        <label for="sf-coach">Coach <span class="req">*</span></label>
        <select id="sf-coach" v-model="form.id_coach" class="select" :disabled="!!lockedCoachId">
          <option value="" disabled>Choisir un coach</option>
          <option v-for="c in coachs" :key="c.id_coach" :value="c.id_coach">
            {{ fullName(c) }} — {{ c.specialite }}
          </option>
        </select>
      </div>
      <div class="field">
        <label for="sf-salle">N° de salle <span class="req">*</span></label>
        <input id="sf-salle" v-model.number="form.id_salle" type="number" min="1" class="input" />
      </div>
      <div class="field">
        <label for="sf-max">Places max <span class="req">*</span></label>
        <input id="sf-max" v-model.number="form.nb_max_participant" type="number" min="5" class="input" />
        <span class="field-hint">Minimum 5</span>
      </div>
    </div>
    <div class="form-actions">
      <button type="button" class="btn btn-ghost" @click="emit('cancel')">Annuler</button>
      <button type="submit" class="btn btn-primary" :disabled="loading">
        <span v-if="loading" class="spinner spinner-sm" /> Créer la séance
      </button>
    </div>
  </form>
</template>
