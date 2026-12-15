-- ============================================================
-- MIGRATION : comptes avec rôles (adhérent / coach / admin)
-- Base : fitness (MariaDB)
-- 1. Table role          -> Solution 2 (recommandée)
-- 2. Relation compte -> role (clé étrangère id_role)
-- 3. Table droit + table de liaison role_droit
-- 4. Table UTILISATEUR : identité partagée (adherent et coach)
--    + lien de connexion compte (utilisateur.id_compte, clé étrangère)
-- ============================================================

-- ------------------------------------------------------------
-- 1. TABLE ROLE
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS role (
    id_role  INT AUTO_INCREMENT PRIMARY KEY,
    nom      VARCHAR(50) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- 2. LIAISON COMPTE -> ROLE  (un compte a UN seul rôle)
-- ------------------------------------------------------------
ALTER TABLE compte
    ADD COLUMN id_role INT NULL;

ALTER TABLE compte
    ADD CONSTRAINT fk_compte_role
    FOREIGN KEY (id_role) REFERENCES role (id_role);

-- ------------------------------------------------------------
-- 3. TABLE DROIT + LIAISON ROLE <-> DROIT (beaucoup à beaucoup)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS droit (
    id_droit  INT AUTO_INCREMENT PRIMARY KEY,
    libelle   VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS role_droit (
    id_role  INT NOT NULL,
    id_droit INT NOT NULL,
    PRIMARY KEY (id_role, id_droit),
    CONSTRAINT fk_rd_role  FOREIGN KEY (id_role)  REFERENCES role (id_role)  ON DELETE CASCADE,
    CONSTRAINT fk_rd_droit FOREIGN KEY (id_droit) REFERENCES droit (id_droit) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ------------------------------------------------------------
-- 4. TABLE UTILISATEUR : identité d'une personne (partagée
--    par les fiches adherent et coach). Elle porte aussi le lien
--    de connexion au compte (id_compte, clé étrangère, 1-1).
--    adherent / coach sont reliés par id_utilisateur.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS utilisateur (
    id_utilisateur  INT AUTO_INCREMENT PRIMARY KEY,
    nom             VARCHAR(100) NOT NULL,
    prenom          VARCHAR(100) NOT NULL,
    date_naissance  DATE NULL,
    adresse         VARCHAR(255) NULL,
    telephone       VARCHAR(20) NULL,
    sexe            INT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

ALTER TABLE adherent
    ADD COLUMN id_utilisateur INT NULL,
    ADD CONSTRAINT fk_adherent_utilisateur
    FOREIGN KEY (id_utilisateur) REFERENCES utilisateur (id_utilisateur);

ALTER TABLE coach
    ADD COLUMN id_utilisateur INT NULL,
    ADD CONSTRAINT fk_coach_utilisateur
    FOREIGN KEY (id_utilisateur) REFERENCES utilisateur (id_utilisateur);

-- (Le déplacement des données existantes vers la table utilisateur
--  puis la suppression des colonnes dupliquées sont effectués par
--  scripts/migrate.js après l'exécution de ce fichier.)

-- ------------------------------------------------------------
-- 5. LIEN COMPTE <-> UTILISATEUR
--    id_compte est une clé étrangère de la table utilisateur
--    (relation 1-1 : un compte = une personne).
--    Le lien vers les fiches adherent / coach passe donc par
--    utilisateur. Les anciennes colonnes adherent.id_compte et
--    coach.id_compte sont supprimées par scripts/migrate.js.
-- ------------------------------------------------------------
ALTER TABLE utilisateur
    ADD COLUMN id_compte INT NULL,
    ADD CONSTRAINT uq_utilisateur_compte UNIQUE (id_compte),
    ADD CONSTRAINT fk_utilisateur_compte
    FOREIGN KEY (id_compte) REFERENCES compte (id_compte);

-- ============================================================
-- JEU DE DONNÉES
-- ============================================================
INSERT IGNORE INTO role (nom) VALUES ('adherent'), ('coach'), ('admin');

INSERT IGNORE INTO droit (libelle) VALUES
    ('adherent.consulter'),
    ('adherent.creer'),
    ('adherent.modifier'),
    ('adherent.supprimer'),
    ('coach.gerer'),
    ('seance.creer'),
    ('presence.enregistrer'),
    ('inscription.gerer'),
    ('abonnement.creer'),
    ('compte.creer');

-- Rôle ADHERENT : gère ses propres inscriptions
INSERT IGNORE INTO role_droit (id_role, id_droit)
SELECT r.id_role, d.id_droit FROM role r, droit d
WHERE r.nom = 'adherent' AND d.libelle IN ('inscription.gerer');

-- Rôle COACH : consulte les adhérents, crée des séances, gère présences/inscriptions
INSERT IGNORE INTO role_droit (id_role, id_droit)
SELECT r.id_role, d.id_droit FROM role r, droit d
WHERE r.nom = 'coach' AND d.libelle IN
    ('adherent.consulter', 'seance.creer', 'presence.enregistrer', 'inscription.gerer');

-- Rôle ADMIN : tous les droits
INSERT IGNORE INTO role_droit (id_role, id_droit)
SELECT r.id_role, d.id_droit FROM role r, droit d
WHERE r.nom = 'admin';

-- ============================================================
-- AFFECTATION DES COMPTES EXISTANTS
-- (d'après le lien utilisateur.id_compte)
-- ============================================================
UPDATE compte c
JOIN role rc ON rc.nom = 'coach'
JOIN utilisateur u ON u.id_compte = c.id_compte
JOIN coach co ON co.id_utilisateur = u.id_utilisateur
SET c.id_role = rc.id_role
WHERE c.id_role IS NULL;

UPDATE compte c
JOIN role ra ON ra.nom = 'adherent'
JOIN utilisateur u ON u.id_compte = c.id_compte
JOIN adherent a ON a.id_utilisateur = u.id_utilisateur
SET c.id_role = ra.id_role
WHERE c.id_role IS NULL;

-- Les comptes restants deviennent adhérents par défaut
UPDATE compte c
JOIN role ra ON ra.nom = 'adherent'
SET c.id_role = ra.id_role
WHERE c.id_role IS NULL;
