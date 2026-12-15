# Authentification, rôles et droits — Shababi Mayotte

## 1. Un seul login pour les rôles adhérent et coach (Solution 2)

Un **seul compte / un seul mot de passe / un seul endpoint de login** pour tout le
monde. Le rôle n'est jamais « en dur » dans le code ni dans le token : il est
stocké dans la **table `role`**, liée à `compte` par une clé étrangère, et lu
**dans la table `compte` à chaque requête**. L'identité des personnes vit dans une
**table `utilisateur`** partagée par les fiches adhérent et coach, et c'est cette
table qui porte le lien de connexion (`utilisateur.id_compte`, clé étrangère
vers `compte`).

### Schéma créé (migration `sql/migration_roles_droits.sql`)

```
role                 droit
────                 ─────
id_role  (PK)        id_droit (PK)
nom                  libelle
  │                    ▲
  │ role_droit         │
  └──────(PK composite)┘

compte
──────
id_compte (PK)
EMAIL
password_hash
id_role  ──────────► role.id_role   (FK : un compte a un seul rôle)
  ▲
  │ fk_utilisateur_compte + uq_utilisateur_compte (1-1)
  └── utilisateur (id_utilisateur PK, nom, prenom, date_naissance,
                   adresse, telephone, sexe, id_compte FK)
         ▲                    ▲
         │                    └── fk_coach_utilisateur
         └─── fk_adherent_utilisateur
              adherent (id_adherent PK, id_abonnement, contrat, id_utilisateur, …)
              coach    (id_coach PK, specialite, id_utilisateur)
```

La table **`utilisateur`** contient l'**identité d'une personne** (nom, prénom,
date de naissance, adresse, téléphone, sexe) — une seule ligne par personne,
partagée par sa fiche adhérent et/ou coach. Elle porte aussi le **lien de
connexion** : `utilisateur.id_compte` est une **clé étrangère** vers `compte`
(relation 1-1). Les fiches `adherent` et `coach` ne gardent que leurs champs
**métier** (contrat, abonnement / spécialité) et pointent vers leur identité
par `id_utilisateur`.

**Chaîne complète : `compte` → `utilisateur` → `adherent` / `coach`.**

### Les 3 liens de la chaîne compte ↔ utilisateur ↔ fiche

| Lien | Contrainte | Signification |
|---|---|---|
| `utilisateur.id_compte → compte.id_compte` | FK `fk_utilisateur_compte` + unique `uq_utilisateur_compte` | Un compte = **une seule** personne (relation 1-1) |
| `adherent.id_utilisateur → utilisateur.id_utilisateur` | FK `fk_adherent_utilisateur` | La fiche adhérent récupère son identité **et** son compte |
| `coach.id_utilisateur → utilisateur.id_utilisateur` | FK `fk_coach_utilisateur` | La fiche coach récupère son identité **et** son compte |

Ces liens servent à 3 endroits :

1. **Création du compte** : `POST /auth/register/adherent/:id` (admin) crée le
   compte puis écrit `utilisateur.id_compte` (`createAccountAdherent` →
   `updateCompteAdherent`), idem pour `POST /auth/register/coach/:id`.
2. **Vérification d'identité** : le middleware retrouve la fiche à partir du
   token via `utilisateur.id_compte = req.auth.id_compte` (`findByIdCompte`) — c'est
   ce qui permet à un adhérent de ne modifier que **sa propre** fiche.
3. **`GET /auth/me`** : affiche le compte connecté et sa fiche liée.

> Résumé : `compte.id_role` dit **quoi** l'utilisateur a le droit de faire
> (rôle/droits) ; `utilisateur.id_compte` dit **qui** est connecté (adhérent ou
> coach). Un seul endroit porte le lien : la table `utilisateur`.

- `role` : `adherent`, `coach`, `admin`
- `droit` : permissions fines (`adherent.supprimer`, `seance.creer`, …)
- `role_droit` : table de liaison **beaucoup-à-beaucoup** rôle ↔ droit
  - adherent → `inscription.gerer`
  - coach → `adherent.consulter`, `seance.creer`, `presence.enregistrer`, `inscription.gerer`
  - admin → tous les droits

Le token JWT ne contient **que** `{ sub: id_compte }` : le rôle n'est jamais porté
par le token. À chaque requête protégée, le middleware `authenticate` relit le
rôle **directement dans la table `compte`** (jointure avec `role`) — un compte
qui change de rôle est reconnu immédiatement, sans invalider ses tokens.

Le login (`POST /auth/login`) renvoie `{ token, utilisateur: { id_compte, email, role } }`.
`POST /auth/register` crée un compte **sans rôle** ; le rôle est attribué
automatiquement quand un admin relie le compte à une fiche
(`POST /auth/register/adherent/:id` ou `/coach/:id` → rôle déduit de la fiche).

**Ré-appliquer la migration** (idempotente) :

```bash
node scripts/migrate.js
```

---

## 2. Les 3 types de routes

### a) Route PUBLIQUE — aucun token exigé

| Route | Description |
|---|---|
| `GET /` | Hello World |
| `POST /auth/login` | Connexion (adhérent ou coach) |
| `POST /auth/register` | Création libre de compte (**sans rôle** tant qu'aucune fiche n'est liée) |
| `GET /seances` | Planning des séances |
| `GET /abonnements` | Catalogue des abonnements |
| `GET /coachs`, `GET /coachs/:id` | Annuaire des coachs |

### b) Route PROTÉGÉE — token exigé + vérification d'identité

« Exemple : modifiez ses informations personnelles » — un adhérent n'agit que
sur **sa propre** fiche (le middleware compare `id_adherent` lié au `id_compte`
du token avec l'`:id` de l'URL ; coach et admin passent).

| Route | Qui peut |
|---|---|
| `GET /auth/me` | n'importe quel utilisateur connecté (rôle + droits + `id_adherent` / `id_coach` de la fiche liée) |
| `GET /adherents/:id` | soi-même, ou coach/admin |
| `GET /adherents/:id/participations` | soi-même, ou coach/admin — séances auxquelles l'adhérent est inscrit |
| `PUT /adherents/:id` | soi-même (info perso), ou coach/admin |
| `GET /participations/:id_adherent/:id_seance` | soi-même, ou coach/admin |
| `POST /participations` | soi-même (**l'id_adherent est forcé côté serveur**) ; coach/admin pour autrui |
| `DELETE /participations/:id_adherent/:id_seance` | soi-même, ou coach/admin |

### c) Route PROTÉGÉE PAR RÔLE (et par droit)

| Route | Rôle exigé | Droit exigé |
|---|---|---|
| `GET /adherents` | coach, admin | — |
| `POST /adherents` | admin | — |
| `DELETE /adherents/:id` | admin | `adherent.supprimer` |
| `POST /coachs`, `PUT /coachs/:id`, `DELETE /coachs/:id` | admin | — |
| `POST /seances` | coach, admin | `seance.creer` |
| `POST /abonnements` | admin | — |
| `PUT /participations/:id_adherent/:id_seance` (présence) | coach, admin | `presence.enregistrer` |
| `POST /auth/register/adherent/:id` | admin | — |
| `POST /auth/register/coach/:id` | admin | — |
| `GET /seances/:id/participants` | coach, admin | — |
| `GET /auth/comptes/non-lies` | admin | — |
| `PUT /auth/lier/adherent/:id` (body `{ id_compte }`) | admin | — |
| `PUT /auth/lier/coach/:id` (body `{ id_compte }`) | admin | — |

`PUT /auth/lier/...` relie un compte **déjà existant** (créé via `POST /auth/register`)
à une fiche : le rôle est déduit de la fiche. Refus : `404` compte/fiche introuvable,
`409` compte déjà relié ou fiche ayant déjà un compte.

Codes retour : `401` = pas de token / token invalide ; `403` = token valide mais
rôle ou droit ou identité insuffisant.

---

## 3. Les middlewares (`src/middlewares/auth.js`)

| Middleware | Rôle |
|---|---|
| `authenticate` | Vérifie le JWT puis **relit le rôle dans `compte`** : `req.auth = { id_compte, role }` (le token ne porte pas le rôle) |
| `requireRole('coach', 'admin')` | Route protégée **par rôle** → 403 sinon |
| `requireDroit('seance.creer')` | Route protégée **par droit** (consulte `role_droit`) → 403 sinon |
| `verifierIdentiteAdherent('id')` | Route protégée : adhérent limité à sa fiche ; coach/admin libres |
| `forcerIdentiteAdherent` | Écrase `body.id_adherent` par celui du compte connecté |

---

## 4. Script de test de bout en bout

```bash
PORT=3000 node src/app.js        # terminal 1
node scripts/test_auth_e2e.js    # terminal 2 — 46 assertions
```

Le test crée des comptes jetables (`*@zztest@test.fr`), vérifie les 46 scénarios
(200/401/403 selon le rôle), puis nettoie ses données.

---

## 5. Démonstration curl rapide

```bash
# 1. Se connecter en adhérent
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"amdoulabdallah7@gmail.com","password":"VOTRE_MDP"}'
# → {"token":"eyJ...","utilisateur":{"id_compte":1,"email":"...","role":"adherent"}}

# 2. Route publique (pas de token)
curl http://localhost:3000/seances

# 3. Route protégée sans token → 401
curl http://localhost:3000/adherents

# 4. Route protégée par rôle avec un token d'adhérent → 403
curl http://localhost:3000/adherents -H "Authorization: Bearer TOKEN_ADHERENT"

# 5. Route protégée par rôle avec un token coach → 200
curl http://localhost:3000/adherents -H "Authorization: Bearer TOKEN_COACH"

# 6. infos du compte connecté (rôle + droits)
curl http://localhost:3000/auth/me -H "Authorization: Bearer TOKEN"
```

> **Note** : les deux comptes existants ont été affectés automatiquement par la
> migration — `amdoulabdallah7@gmail.com` → rôle **adherent**,
> `amdoulabdallah8@gmail.com` → rôle **coach** (via `utilisateur.id_compte = 2`,
> coach Assani Karim).
> Pour donner le rôle **admin** à un compte :
>
> ```sql
> UPDATE compte SET id_role = (SELECT id_role FROM role WHERE nom = 'admin')
> WHERE EMAIL = 'adresse@email.fr';
> ```
<!-- const authService = require('../services/authService');
const roleModel = require('../models/roleModel');

const createCompte = async (req, res, next) =>{
    try{
        ///POST /auth/register : la création libre donne toujours le rôle adherent
        const result = await authService.createAccount(req.body, 'adherent');
        if(!result.success){
            if (result.error == 'EMAIL_UTILISE'){
                return res.status(409).json({message: 'Email déjà utilisé' });
            }
            if (result.error == 'ROLE_INCONNU'){
                return res.status(400).json({message: 'Rôle inconnu' });
            }
        }

        return res.status(201).json(result.data);
    }
    catch(err){
        next(err);
    }
}

//Créer un compte pour un adhérent
const createCompteAdherent = async (req, res, next) => {
    try{
        const result = await authService.createAccountAdherent(req.validateId, req.body);
        if(!result.success){
            if (result.error == 'EMAIL_UTILISE'){
                return res.status(409).json({message: 'Email déjà utilisé' });
            }
        }

        return res.status(201).json(result.data);
    }
    catch(err){
        next(err);
    }
}

//Créer un compte pour un coach
const createCompteCoach = async (req, res, next) => {
    try{
        const result = await authService.createAccountCoach(req.validateId, req.body);
        if(!result.success){
            if (result.error == 'EMAIL_UTILISE'){
                return res.status(409).json({message: 'Email déjà utilisé' });
            }
        }

        return res.status(201).json(result.data);
    }
    catch(err){
        next(err);
    }
}

async function login(req, res, next) {
    try {
        const { email, password } = req.body;
        const result = await authService.Login(email, password);
        return res.json(result);
    } catch (err) {
        next(err);
    }
}

///GET /auth/me - route protégée : renvoie le compte connecté + ses droits
async function me(req, res, next) {
    try {
        const compte = await authService.findByEmailById(req.auth.id_compte);
        if (!compte) {
            return res.status(404).json({message: 'Compte introuvable'});
        }

        ///Droits du rôle associés au compte (table role_droit / droit)
        const droits = compte.id_role
            ? await roleModel.findDroitsByIdRole(compte.id_role)
            : [];

        return res.json({
            id_compte: compte.id_compte,
            email: compte.EMAIL,
            role: compte.role,
            droits: droits.map(d => d.libelle)
        });
    } catch (err) {
        next(err);
    }
}

module.exports = {
    createCompte,
    createCompteAdherent,
    createCompteCoach,
    login,
    me
}
 -->