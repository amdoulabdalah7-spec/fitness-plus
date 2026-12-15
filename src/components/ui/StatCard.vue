<script setup>
defineProps({
  label: { type: String, required: true },
  value: { type: [String, Number], default: '—' },
  icon: { type: [Object, Function], default: null },
  tone: { type: String, default: 'primary' }, // primary | accent | info | success
  hint: { type: String, default: '' },
})
</script>

<template>
  <div class="stat card">
    <div class="stat-icon" :class="`tone-${tone}`">
      <component :is="icon" v-if="icon" />
    </div>
    <div>
      <div class="stat-value">{{ value }}</div>
      <div class="stat-label">{{ label }}</div>
      <div v-if="hint" class="text-xs muted">{{ hint }}</div>
    </div>
  </div>
</template>

<style scoped>
.stat {
  display: flex;
  align-items: center;
  gap: 16px;
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.stat-icon svg { width: 22px; height: 22px; }
.tone-primary { background: var(--primary-soft); color: var(--primary); }
.tone-accent { background: var(--accent-soft); color: var(--accent); }
.tone-info { background: var(--info-soft); color: var(--info); }
.tone-success { background: var(--success-soft); color: var(--success); }

.stat-value {
  font-family: var(--font-display);
  font-size: 1.7rem;
  font-weight: 700;
  line-height: 1.1;
}

.stat-label {
  font-size: 0.85rem;
  color: var(--muted);
}
</style>
