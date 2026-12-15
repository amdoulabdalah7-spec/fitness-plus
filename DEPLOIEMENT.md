# Déployer Fitness+ sur alwaysdata

Un seul **site Node.js** sert à la fois le front Vue (compilé) et l'API Express :

```
https://[compte].alwaysdata.net/            -> pages du site (Vue)
https://[compte].alwaysdata.net/api/...     -> API Express
                     │
                     ▼
         MariaDB alwaysdata (mysql-[compte].alwaysdata.net)
```

> Partout ci-dessous, remplace **`[compte]`** par le nom de ton compte alwaysdata.

---

## Étape 1 — Créer la base de données

1. Dans l'administration alwaysdata : **Bases de données > MySQL**.
2. **Ajouter une base de données** : nom `abdalla_api`.
3. Note l'**utilisateur** MySQL (par défaut `[compte]`) et son **mot de passe**
   (onglet *Utilisateurs* : tu peux en créer un ou changer le mot de passe).
4. Ouvre **https://phpmyadmin.alwaysdata.com/** et connecte-toi avec cet utilisateur.
5. Sélectionne la base `abdalla_api` → onglet **Importer** → choisis le fichier
   `serveur_express_10/sql/fitness_export.sql` (sur ton PC) → **Importer**.

> Le fichier d'export a été généré depuis ta base locale. Pour le régénérer plus tard :
> ```bash
> "C:\Program Files\MariaDB 12.3\bin\mariadb-dump.exe" -u root -p --single-transaction --no-create-db --routines --triggers fitness > serveur_express_10/sql/fitness_export.sql
> ```

---

## Étape 2 — Préparer le paquet à envoyer (sur ton PC)

À la racine du projet (`fitnes+`) :

```bash
npm run deploy:pack
```

Cela compile le front et crée **`fitness-deploy.tar.gz`** contenant `dist/` et
`serveur_express_10/` (sans `node_modules`, sans `.env`, sans l'export SQL).

---

## Étape 3 — Envoyer le paquet sur le serveur

1. Active l'accès SSH : **Accès distant > SSH** → modifie l'utilisateur et coche
   *Activer la connexion par mot de passe*.
2. Envoie le fichier avec **FileZilla** (SFTP) :
   - Hôte : `sftp://ssh-[compte].alwaysdata.net` — Port : `22`
   - Identifiant / mot de passe : ceux de l'utilisateur SSH
   - Glisse `fitness-deploy.tar.gz` dans le dossier d'accueil (`/home/[compte]`)

   ou en ligne de commande :
   ```bash
   scp fitness-deploy.tar.gz [compte]@ssh-[compte].alwaysdata.net:~/
   ```

---

## Étape 4 — Installer sur le serveur (SSH)

```bash
ssh [compte]@ssh-[compte].alwaysdata.net

mkdir -p ~/fitness
tar -xzf ~/fitness-deploy.tar.gz -C ~/fitness
cd ~/fitness/serveur_express_10

# Installer les dépendances SUR le serveur (bcrypt doit être compilé pour Linux :
# ne jamais copier le node_modules de Windows)
npm install --omit=dev

# Créer le .env de production
cp .env.production.example .env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"   # -> copie ce secret
nano .env      # remplis DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, JWT_SECRET  (Ctrl+O, Entrée, Ctrl+X)
```

> Dans le `.env` de production : **ne mets pas `PORT`** (alwaysdata le fournit) et garde
> `SERVE_FRONT=true`.

---

## Étape 5 — Choisir la version de Node.js

**Environnement > Node.js** : sélectionne une version **LTS récente (22 ou plus)**.
Express 5 nécessite Node 18 minimum.

---

## Étape 6 — Créer le site

**Web > Sites > Ajouter un site** :

| Champ | Valeur |
|---|---|
| Adresses | `[compte].alwaysdata.net` |
| Type | **Node.js** |
| Commande | `node /home/[compte]/fitness/serveur_express_10/src/app.js` |
| Répertoire de travail *(si le champ existe)* | `/home/[compte]/fitness/serveur_express_10` |

Enregistre. L'application écoute automatiquement sur l'`IP` et le `PORT` fournis par
alwaysdata (voir `src/app.js`).

---

## Étape 7 — Vérifier

- **https://[compte].alwaysdata.net** → la page d'accueil s'affiche
- **https://[compte].alwaysdata.net/api/seances** → la liste des séances en JSON
- Connexion sur **/connexion** avec ton compte admin.
  Si besoin de (re)définir un mot de passe, en SSH :
  ```bash
  cd ~/fitness/serveur_express_10
  node scripts/reset_password.js ton@email.fr UnVraiMotDePasse
  ```

---

## Mettre à jour le site plus tard

```bash
# sur ton PC
npm run deploy:pack
scp fitness-deploy.tar.gz [compte]@ssh-[compte].alwaysdata.net:~/

# sur le serveur
ssh [compte]@ssh-[compte].alwaysdata.net
tar -xzf ~/fitness-deploy.tar.gz -C ~/fitness        # le .env du serveur est conservé
cd ~/fitness/serveur_express_10 && npm install --omit=dev
```

Puis **Web > Sites** → bouton **Redémarrer** sur le site.

---

## En cas de problème

| Symptôme | Cause probable | Que faire |
|---|---|---|
| Erreur 502 / site indisponible | l'application a planté au démarrage | consulter les logs dans `~/admin/logs/` (SSH), vérifier la commande du site |
| « Erreur de connexion à MariaDB » dans les logs | mauvais identifiants BDD | vérifier `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` dans `.env` |
| Page blanche / 404 sur les pages | front non trouvé | vérifier que `~/fitness/dist/index.html` existe et que `SERVE_FRONT=true` |
| « Identifiants invalides » | mot de passe différent en production | `node scripts/reset_password.js ...` (voir étape 7) |
| `Cannot find module 'bcrypt'` | dépendances non installées | `npm install --omit=dev` dans `serveur_express_10` |

## Développement local (inchangé)

```bash
cd serveur_express_10 && npm start     # API sur http://localhost:3000 (sans /api)
npm run dev                            # front sur http://localhost:5173 (proxy /api -> 3000)
```
