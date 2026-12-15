<script setup>
defineProps({ compact: { type: Boolean, default: false } })
</script>

<template>
  <RouterLink to="/" class="logo" aria-label="Fitness+ — accueil">
    <span class="logo-mark">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round">
        <path d="M12 5v14M5 12h14" />
      </svg>
    </span>
    <span v-if="!compact" class="logo-text">FITNESS<span>+</span></span>
  </RouterLink>
</template>

<style scoped>
.logo {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.logo-mark {
  width: 36px;
  height: 36px;
  border-radius: 11px;
  display: grid;
  place-items: center;
  background: var(--primary);
  color: var(--primary-ink);
  transform: rotate(-6deg);
  transition: transform 0.25s;
}

.logo:hover .logo-mark { transform: rotate(84deg); }
.logo-mark svg { width: 20px; height: 20px; }

.logo-text {
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 1.25rem;
  letter-spacing: 0.04em;
}

.logo-text span { color: var(--primary); }
</style>
