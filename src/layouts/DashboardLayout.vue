<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { CalendarDays, LogOut, Menu, X } from 'lucide-vue-next'
import AppLogo from '@/components/ui/AppLogo.vue'
import BackButton from '@/components/ui/BackButton.vue'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { initials, roleLabel } from '@/utils/format'

const auth = useAuthStore()
const ui = useUiStore()
const router = useRouter()
const route = useRoute()
const sidebarOpen = ref(false)

// Le menu est construit à partir des routes (meta.nav) et filtré selon le rôle
const navItems = computed(() =>
  router
    .getRoutes()
    .filter((r) => r.meta.nav && r.path.startsWith('/espace'))
    .filter((r) => !r.meta.roles || auth.hasRole(...r.meta.roles))
    .map((r) => ({ name: r.name, title: r.meta.title, icon: r.meta.icon })),
)

const currentTitle = computed(() => route.meta.title || 'Espace membre')

watch(() => route.fullPath, () => (sidebarOpen.value = false))

async function logout() {
  const ok = await ui.confirm({ title: 'Se déconnecter ?', confirmText: 'Déconnexion' })
  if (!ok) return
  auth.logout()
  ui.toast('À bientôt !', 'info')
  router.push({ name: 'home' })
}
</script>

<template>
  <div class="dash">
    <aside class="sidebar" :class="{ open: sidebarOpen }">
      <div class="sidebar-head">
        <AppLogo />
        <button class="btn btn-ghost btn-icon btn-sm close-side" aria-label="Fermer le menu" @click="sidebarOpen = false">
          <X />
        </button>
      </div>

      <nav class="side-nav" aria-label="Menu espace membre">
        <span class="side-label">Espace membre</span>
        <RouterLink
          v-for="item in navItems"
          :key="item.name"
          :to="{ name: item.name }"
          class="side-link"
          :class="{ active: route.name === item.name || (item.name === 'adherents' && route.name === 'adherent-detail') }"
        >
          <component :is="item.icon" />
          {{ item.title }}
        </RouterLink>

        <span class="side-label">Le club</span>
        <RouterLink :to="{ name: 'planning' }" class="side-link"><CalendarDays /> Planning public</RouterLink>
      </nav>

      <div class="side-user">
        <div class="avatar">{{ initials(auth.user) !== '?' ? initials(auth.user) : auth.user?.email?.[0]?.toUpperCase() }}</div>
        <div class="side-user-info">
          <div class="fw-600 text-sm ellipsis">{{ auth.displayName }}</div>
          <div class="text-xs muted">{{ roleLabel(auth.role) }}</div>
        </div>
        <button class="btn btn-ghost btn-icon btn-sm" title="Déconnexion" aria-label="Déconnexion" @click="logout">
          <LogOut />
        </button>
      </div>
    </aside>

    <div v-if="sidebarOpen" class="backdrop" @click="sidebarOpen = false" />

    <div class="main">
      <header class="topbar">
        <button class="btn btn-ghost btn-icon burger" aria-label="Ouvrir le menu" @click="sidebarOpen = true"><Menu /></button>
        <BackButton icon-only />
        <span class="topbar-title">{{ currentTitle }}</span>
        <span class="badge badge-primary role-badge">{{ roleLabel(auth.role) }}</span>
      </header>

      <main class="content">
        <RouterView v-slot="{ Component, route: r }">
          <Transition name="fade" mode="out-in">
            <component :is="Component" :key="r.fullPath" />
          </Transition>
        </RouterView>
      </main>
    </div>
  </div>
</template>

<style scoped>
.dash {
  min-height: 100vh;
  display: flex;
}

.sidebar {
  width: 264px;
  flex-shrink: 0;
  position: sticky;
  top: 0;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--bg-soft);
  border-right: 1px solid var(--border);
  padding: 20px 14px;
}

.sidebar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 8px 20px;
}

.close-side { display: none; }

.side-nav {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  overflow-y: auto;
}

.side-label {
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--muted);
  padding: 18px 12px 8px;
}

.side-link {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  font-size: 0.92rem;
  font-weight: 500;
  color: var(--text-soft);
  transition: background 0.15s, color 0.15s;
}

.side-link svg { width: 19px; height: 19px; }
.side-link:hover { background: var(--surface-2); color: var(--text); }

.side-link.active {
  background: var(--primary-soft);
  color: var(--primary);
}

.side-user {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  border-radius: 12px;
  background: var(--surface);
  border: 1px solid var(--border);
}

.side-user-info { flex: 1; min-width: 0; }
.ellipsis { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.topbar {
  height: 64px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 32px;
  border-bottom: 1px solid var(--border);
  position: sticky;
  top: 0;
  z-index: 20;
  background: rgba(10, 13, 20, 0.8);
  backdrop-filter: blur(12px);
}

.topbar-title {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 1.05rem;
}

.role-badge { margin-left: auto; }
.burger { display: none; }

.content {
  padding: 32px;
  max-width: 1280px;
  width: 100%;
}

.backdrop { display: none; }

@media (max-width: 960px) {
  .sidebar {
    position: fixed;
    left: 0;
    z-index: 100;
    transform: translateX(-100%);
    transition: transform 0.25s ease;
  }

  .sidebar.open { transform: none; box-shadow: var(--shadow); }
  .close-side, .burger { display: inline-flex; }

  .backdrop {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 90;
    background: rgba(0, 0, 0, 0.55);
  }

  .topbar { padding: 0 16px; }
  .content { padding: 20px 16px; }
}
</style>
