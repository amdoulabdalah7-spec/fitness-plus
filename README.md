# Fitness+ — Front Vue 3

Front-end Vue 3 (Vite, Vue Router, Pinia, Axios) de l'API Express `serveur_express_10`.

## Lancer le projet

```bash
# 1. API (port 3000)
cd serveur_express_10
npm start

# 2. Front (port 5173) — dans un autre terminal, à la racine
npm install
npm run dev
```

En développement, le front appelle `/api/...` et Vite redirige vers `http://localhost:3000`
(voir `vite.config.js`). En production, renseigner `VITE_API_URL` (voir `.env.example`).

## Structure

```
src/
├── api/                 Couche d'accès à l'API (un fichier par ressource)
│   ├── http.js          Instance axios : token JWT, erreurs normalisées, 401 -> déconnexion
│   ├── auth.api.js  adherents.api.js  coachs.api.js
│   └── seances.api.js  abonnements.api.js  participations.api.js
├── stores/              Pinia
│   ├── auth.js          token, utilisateur (/auth/me), hasRole(), can(droit)
│   └── ui.js            toasts + boîte de confirmation globale
├── composables/
│   ├── useAsync.js      loading / error / data pour un appel API
│   └── useInscriptions.js  statut d'inscription d'un adhérent sur des séances
├── router/index.js      Routes + guards (requiresAuth, guestOnly, roles)
├── layouts/             PublicLayout (navbar) / DashboardLayout (sidebar selon le rôle)
├── components/
│   ├── ui/              BaseModal, AsyncState, PageHeader, StatCard, Toasts, Confirm…
│   ├── forms/           AdherentForm, CoachForm, SeanceForm, AbonnementForm, AccesForm
│   └── SeanceCard, CoachCard, AbonnementCard
├── views/
│   ├── public/          Accueil, Planning, Coachs, Détail coach, Abonnements
│   ├── auth/            Connexion, Inscription
│   └── dashboard/       Tableau de bord, Profil, Mes séances, Adhérents, Fiche adhérent,
│                        Séances & présences, Coachs (admin), Abonnements (admin)
└── utils/format.js      Dates, heures, prix, noms
```

## Routes

| URL | Accès |
|---|---|
| `/`, `/planning`, `/coachs`, `/coachs/:id`, `/abonnements` | public |
| `/connexion`, `/inscription` | visiteurs non connectés |
| `/espace` (tableau de bord), `/espace/profil` | connecté |
| `/espace/mes-seances` | adhérent |
| `/espace/adherents`, `/espace/adherents/:id`, `/espace/seances` | coach, admin |
| `/espace/coachs`, `/espace/abonnements` | admin |

Les rôles sont toujours relus via `GET /auth/me` (le token ne contient que l'id du compte),
le menu de l'espace membre est généré à partir des `meta` des routes et filtré selon le rôle.
