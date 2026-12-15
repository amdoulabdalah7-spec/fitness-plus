<script setup>
import BackButton from '@/components/ui/BackButton.vue'
</script>

<template>
  <div class="not-found">
    <div class="back container"><BackButton /></div>
    <div class="container">
      <p class="code">404</p>
      <h1>Page introuvable</h1>
      <p class="muted">Cette page n’existe pas ou a été déplacée.</p>
      <div class="row" style="justify-content: center">
        <RouterLink to="/" class="btn btn-primary">Retour à l’accueil</RouterLink>
        <RouterLink :to="{ name: 'planning' }" class="btn btn-outline">Voir le planning</RouterLink>
      </div>
    </div>
  </div>
</template>

<style scoped>
.not-found {
  position: relative;
  min-height: 100vh;
  display: grid;
  place-items: center;
  text-align: center;
  background: radial-gradient(circle at center, rgba(198, 244, 50, 0.08), transparent 55%);
}

.back {
  position: absolute;
  top: 20px;
  left: 0;
  right: 0;
  text-align: left;
}

.code {
  font-family: var(--font-display);
  font-size: clamp(6rem, 18vw, 10rem);
  font-weight: 800;
  line-height: 1;
  margin: 0;
  color: var(--primary);
  text-shadow: 0 0 60px rgba(198, 244, 50, 0.35);
}
</style>
