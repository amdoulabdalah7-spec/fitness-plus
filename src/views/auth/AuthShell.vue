<script setup>
import { CalendarCheck, Dumbbell, Zap } from 'lucide-vue-next'

/** Mise en page commune aux écrans de connexion / inscription. */
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
})
</script>

<template>
  <div class="auth container">
    <div class="auth-visual">
      <div class="visual-glow" />
      <span class="eyebrow">Fitness+</span>
      <h2 class="visual-title">Ton énergie,<br /><span class="text-gradient">ton planning.</span></h2>
      <ul class="visual-list">
        <li><CalendarCheck /> Réserve tes séances en un clic</li>
        <li><Dumbbell /> Retrouve tous nos coachs</li>
        <li><Zap /> Suis tes inscriptions en temps réel</li>
      </ul>
    </div>

    <div class="auth-card card">
      <h1 class="auth-title">{{ title }}</h1>
      <p v-if="subtitle" class="muted">{{ subtitle }}</p>
      <slot />
    </div>
  </div>
</template>

<style scoped>
.auth {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 48px;
  align-items: center;
  padding: 24px 0 64px;
  min-height: calc(100vh - var(--header-h) - 200px);
}

.auth-visual {
  position: relative;
  padding: 40px;
  border-radius: var(--radius-lg);
  border: 1px solid var(--border);
  background: var(--surface);
  overflow: hidden;
  min-height: 420px;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
}

.visual-glow {
  position: absolute;
  width: 420px;
  height: 420px;
  top: -140px;
  right: -140px;
  background: radial-gradient(circle, rgba(198, 244, 50, 0.25), transparent 65%);
}

.visual-title {
  font-size: clamp(2rem, 4vw, 2.8rem);
  font-weight: 800;
  line-height: 1.05;
  position: relative;
}

.visual-list {
  list-style: none;
  padding: 0;
  margin: 16px 0 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  color: var(--text-soft);
  position: relative;
}

.visual-list li { display: flex; align-items: center; gap: 12px; }
.visual-list svg { width: 20px; height: 20px; color: var(--primary); }

.auth-card {
  padding: 36px;
  max-width: 460px;
  width: 100%;
  justify-self: center;
}

.auth-title { font-size: 1.9rem; margin-bottom: 6px; }

@media (max-width: 860px) {
  .auth { grid-template-columns: 1fr; padding: 32px 0; }
  .auth-visual { display: none; }
  .auth-card { padding: 26px; }
}
</style>
