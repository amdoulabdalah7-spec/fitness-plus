<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { LayoutDashboard, Menu, ShieldCheck, X } from 'lucide-vue-next'
import AppLogo from '@/components/ui/AppLogo.vue'
import BackButton from '@/components/ui/BackButton.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const route = useRoute()
const menuOpen = ref(false)

const links = [
  { to: { name: 'home' }, label: 'Accueil' },
  { to: { name: 'planning' }, label: 'Planning' },
  { to: { name: 'coachs' }, label: 'Coachs' },
  { to: { name: 'abonnements' }, label: 'Abonnements' },
]

watch(() => route.fullPath, () => (menuOpen.value = false))
</script>

<template>
  <div class="public">
    <header class="header">
      <div class="container header-inner">
        <AppLogo />

        <nav class="nav" :class="{ open: menuOpen }" aria-label="Navigation principale">
          <RouterLink v-for="l in links" :key="l.label" :to="l.to" class="nav-link" exact-active-class="active">
            {{ l.label }}
          </RouterLink>
          <div class="nav-cta-mobile">
            <template v-if="auth.isAuthenticated">
              <RouterLink :to="{ name: 'dashboard' }" class="btn btn-primary btn-block">Mon espace</RouterLink>
            </template>
            <template v-else>
              <RouterLink :to="{ name: 'login' }" class="btn btn-outline btn-block">Connexion</RouterLink>
              <RouterLink :to="{ name: 'register' }" class="btn btn-primary btn-block">Rejoindre</RouterLink>
            </template>
          </div>
        </nav>

        <div class="header-cta">
          <template v-if="auth.isAuthenticated">
            <RouterLink :to="{ name: 'dashboard' }" class="btn btn-primary btn-sm">
              <LayoutDashboard /> Mon espace
            </RouterLink>
          </template>
          <template v-else>
            <RouterLink :to="{ name: 'login' }" class="btn btn-ghost btn-sm">Connexion</RouterLink>
            <RouterLink :to="{ name: 'register' }" class="btn btn-primary btn-sm">Rejoindre</RouterLink>
          </template>
        </div>

        <button class="btn btn-ghost btn-icon burger" :aria-expanded="menuOpen" aria-label="Menu" @click="menuOpen = !menuOpen">
          <X v-if="menuOpen" />
          <Menu v-else />
        </button>
      </div>
    </header>

    <main>
      <!-- Bouton retour sur toutes les pages sauf l'accueil -->
      <div v-if="route.name !== 'home'" class="container back-bar">
        <BackButton />
      </div>
      <RouterView v-slot="{ Component }">
        <Transition name="fade" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>

    <footer class="footer">
      <div class="container footer-inner">
        <div>
          <AppLogo />
          <p class="muted text-sm footer-tag">Votre salle, vos séances, vos coachs — au même endroit.</p>
        </div>
        <div class="footer-links">
          <RouterLink v-for="l in links" :key="l.label" :to="l.to" class="muted text-sm">{{ l.label }}</RouterLink>
          <RouterLink v-if="!auth.isAuthenticated" :to="{ name: 'login' }" class="muted text-sm staff-link">
            <ShieldCheck /> Espace coach / admin
          </RouterLink>
        </div>
      </div>
      <div class="container footer-bottom muted text-xs">© {{ new Date().getFullYear() }} Fitness+. Tous droits réservés.</div>
    </footer>
  </div>
</template>

<style scoped>
.public {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

main { flex: 1; }

.back-bar { padding-top: 20px; }

/* aligne la flèche sur le bord du contenu (compense le padding du bouton) */
.back-bar :deep(.back-btn) { margin-left: -12px; }

.header {
  position: sticky;
  top: 0;
  z-index: 50;
  height: var(--header-h);
  background: rgba(10, 13, 20, 0.78);
  backdrop-filter: blur(14px);
  border-bottom: 1px solid var(--border);
}

.header-inner {
  height: 100%;
  display: flex;
  align-items: center;
  gap: 32px;
}

.nav {
  display: flex;
  gap: 4px;
  flex: 1;
}

.nav-link {
  padding: 8px 14px;
  border-radius: 999px;
  font-weight: 500;
  font-size: 0.92rem;
  color: var(--text-soft);
  transition: color 0.15s, background 0.15s;
}

.nav-link:hover { color: var(--text); background: var(--surface-2); }
.nav-link.active { color: var(--primary); background: var(--primary-soft); }

.header-cta { display: flex; gap: 8px; }
.burger { display: none; margin-left: auto; }
.nav-cta-mobile { display: none; }

@media (max-width: 860px) {
  .header-cta { display: none; }
  .burger { display: inline-flex; }

  .nav {
    position: fixed;
    top: var(--header-h);
    left: 0;
    right: 0;
    flex-direction: column;
    padding: 16px;
    gap: 6px;
    background: var(--bg);
    border-bottom: 1px solid var(--border);
    transform: translateY(-110%);
    opacity: 0;
    pointer-events: none;
    transition: transform 0.25s ease, opacity 0.2s;
  }

  .nav.open { transform: none; opacity: 1; pointer-events: auto; }
  .nav-link { padding: 12px 16px; font-size: 1rem; }
  .nav-cta-mobile { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; }
}

.footer {
  border-top: 1px solid var(--border);
  margin-top: 40px;
  padding: 48px 0 24px;
  background: var(--bg-soft);
}

.footer-inner {
  display: flex;
  justify-content: space-between;
  gap: 32px;
  flex-wrap: wrap;
}

.footer-tag { margin-top: 12px; max-width: 320px; }

.footer-links {
  display: flex;
  gap: 24px;
  flex-wrap: wrap;
  align-items: center;
}

.footer-links a:hover { color: var(--text); }
.staff-link { display: inline-flex; align-items: center; gap: 6px; }
.staff-link svg { width: 15px; height: 15px; color: var(--primary); }

.footer-bottom {
  margin-top: 32px;
  padding-top: 20px;
  border-top: 1px solid var(--border);
}
</style>
