import { markRaw } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import { BadgeEuro, CalendarCheck, CalendarCog, Dumbbell, LayoutDashboard, UserRound, Users } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'

/**
 * meta disponibles :
 *  - title        : titre de l'onglet + du menu
 *  - requiresAuth : il faut être connecté
 *  - guestOnly    : réservé aux visiteurs non connectés (connexion / inscription)
 *  - roles        : rôles autorisés (ex. ['coach', 'admin'])
 *  - nav, icon    : apparaît dans le menu de l'espace membre
 *  - backTo       : page de repli du bouton « Retour » quand il n'y a pas d'historique
 */
const routes = [
  // ---------- Site public ----------
  {
    path: '/',
    component: () => import('@/layouts/PublicLayout.vue'),
    children: [
      { path: '', name: 'home', component: () => import('@/views/public/HomeView.vue'), meta: { title: 'Accueil' } },
      { path: 'planning', name: 'planning', component: () => import('@/views/public/PlanningView.vue'), meta: { title: 'Planning' } },
      { path: 'coachs', name: 'coachs', component: () => import('@/views/public/CoachsView.vue'), meta: { title: 'Nos coachs' } },
      {
        path: 'coachs/:id(\\d+)',
        name: 'coach-detail',
        component: () => import('@/views/public/CoachDetailView.vue'),
        props: (route) => ({ id: Number(route.params.id) }),
        meta: { title: 'Coach', backTo: 'coachs' },
      },
      { path: 'abonnements', name: 'abonnements', component: () => import('@/views/public/AbonnementsView.vue'), meta: { title: 'Abonnements' } },
      { path: 'connexion', name: 'login', component: () => import('@/views/auth/LoginView.vue'), meta: { title: 'Connexion', guestOnly: true } },
      { path: 'inscription', name: 'register', component: () => import('@/views/auth/RegisterView.vue'), meta: { title: 'Inscription', guestOnly: true } },
      { path: 'acces-refuse', name: 'forbidden', component: () => import('@/views/ForbiddenView.vue'), meta: { title: 'Accès refusé' } },
    ],
  },

  // ---------- Espace membre (connecté) ----------
  {
    path: '/espace',
    component: () => import('@/layouts/DashboardLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'dashboard',
        component: () => import('@/views/dashboard/DashboardView.vue'),
        meta: { title: 'Tableau de bord', nav: true, icon: markRaw(LayoutDashboard) },
      },
      {
        path: 'profil',
        name: 'profil',
        component: () => import('@/views/dashboard/ProfilView.vue'),
        meta: { title: 'Mon profil', nav: true, icon: markRaw(UserRound) },
      },
      {
        path: 'mes-seances',
        name: 'mes-seances',
        component: () => import('@/views/dashboard/MesSeancesView.vue'),
        meta: { title: 'Mes séances', nav: true, icon: markRaw(CalendarCheck), roles: ['adherent'] },
      },
      {
        path: 'adherents',
        name: 'adherents',
        component: () => import('@/views/dashboard/AdherentsView.vue'),
        meta: { title: 'Adhérents', nav: true, icon: markRaw(Users), roles: ['coach', 'admin'] },
      },
      {
        path: 'adherents/:id(\\d+)',
        name: 'adherent-detail',
        component: () => import('@/views/dashboard/AdherentDetailView.vue'),
        props: (route) => ({ id: Number(route.params.id) }),
        meta: { title: 'Fiche adhérent', roles: ['coach', 'admin'], backTo: 'adherents' },
      },
      {
        path: 'seances',
        name: 'gestion-seances',
        component: () => import('@/views/dashboard/SeancesManageView.vue'),
        meta: { title: 'Séances & présences', nav: true, icon: markRaw(CalendarCog), roles: ['coach', 'admin'] },
      },
      {
        path: 'coachs',
        name: 'gestion-coachs',
        component: () => import('@/views/dashboard/CoachsManageView.vue'),
        meta: { title: 'Coachs', nav: true, icon: markRaw(Dumbbell), roles: ['admin'] },
      },
      {
        path: 'abonnements',
        name: 'gestion-abonnements',
        component: () => import('@/views/dashboard/AbonnementsManageView.vue'),
        meta: { title: 'Abonnements', nav: true, icon: markRaw(BadgeEuro), roles: ['admin'] },
      },
    ],
  },

  // ---------- 404 ----------
  { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/views/NotFoundView.vue'), meta: { title: 'Page introuvable' } },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, from, saved) {
    return saved || { top: 0 }
  },
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  await auth.init()

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.meta.guestOnly && auth.isAuthenticated) {
    return { name: 'dashboard' }
  }
  if (to.meta.roles && !auth.hasRole(...to.meta.roles)) {
    return { name: 'forbidden' }
  }
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · Fitness+` : 'Fitness+'
})

export default router
