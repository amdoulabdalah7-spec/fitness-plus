/// Applique sql/migration_roles_droits.sql sur la base configurée dans .env
/// Usage : node scripts/migrate.js
/// La migration est idempotente : les objets déjà présents (colonnes,
/// contraintes, tables, lignes) sont ignorés sans faire échouer le script.
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME
}).promise();

/// Erreurs « déjà fait » que l'on ignore volontairement :
///   1060 : Duplicate column name
///   1061 : Duplicate key name
///   1826 : Duplicate foreign key constraint name
///   1091 : Can't DROP 'col'; check that column/key exists
const ERREURS_IGNOREES = new Set([1060, 1061, 1826, 1091]);

(async () => {
  try {
    const sql = fs.readFileSync(path.resolve(__dirname, '../sql/migration_roles_droits.sql'), 'utf8');
    console.log(`Application de la migration sur la base "${process.env.DB_NAME}"...`);

    /// Découpage en requêtes individuelles : on retire d'abord les
    /// lignes de commentaire (un ';' ne doit pas découper un
    /// commentaire), puis on découpe sur ';' (aucun littéral du
    /// fichier n'en contient) pour continuer malgré un objet
    /// déjà existant.
    const sqlSansCommentaires = sql
      .split('\n')
      .filter(ligne => !ligne.trim().startsWith('--'))
      .join('\n');
    const requetes = sqlSansCommentaires
      .split(';')
      .map(r => r.trim())
      .filter(r => r.trim() !== '');

    let appliquees = 0, ignorees = 0;
    for (const requete of requetes) {
      try {
        await pool.query(requete);
        appliquees++;
      } catch (err) {
        if (ERREURS_IGNOREES.has(err.errno)) {
          ignorees++;
          console.log(`  • déjà appliqué (${err.errno}) : ${requete.split('\n').pop().slice(0, 80)}...`);
        } else {
          throw err;
        }
      }
    }
    console.log(`Structure appliquée (${appliquees} requêtes exécutées, ${ignorees} ignorées car déjà en place).`);

    /// --------------------------------------------------------
    /// PHASE 2 : déplacer l'identité existante vers la table
    /// utilisateur (une ligne par fiche adherent / coach).
    /// On ne lit les anciennes colonnes QUE si elles existent
    /// encore (elles sont supprimées en phase 3).
    /// --------------------------------------------------------
    console.log('Déplacement des données vers la table utilisateur...');
    let deplacees = 0;

    const colonneExiste = async (table, colonne) => {
      const [rows] = await pool.query(
        'SELECT COUNT(*) AS n FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?',
        [table, colonne]
      );
      return rows[0].n > 0;
    };

    if (await colonneExiste('adherent', 'nom')) {
      const [adherentsSansUtilisateur] = await pool.query(
        'SELECT id_adherent, nom, prenom, date_naissance, adresse, telephone, sexe FROM adherent WHERE id_utilisateur IS NULL'
      );
      for (const a of adherentsSansUtilisateur) {
        const [r] = await pool.query(
          'INSERT INTO utilisateur (nom, prenom, date_naissance, adresse, telephone, sexe) VALUES (?, ?, ?, ?, ?, ?)',
          [a.nom, a.prenom, a.date_naissance, a.adresse, a.telephone, a.sexe]
        );
        await pool.query('UPDATE adherent SET id_utilisateur = ? WHERE id_adherent = ?', [r.insertId, a.id_adherent]);
        deplacees++;
      }
    }

    if (await colonneExiste('coach', 'nom')) {
      const [coachsSansUtilisateur] = await pool.query(
        'SELECT id_coach, nom, prenom, telephone FROM coach WHERE id_utilisateur IS NULL'
      );
      for (const c of coachsSansUtilisateur) {
        const [r] = await pool.query(
          'INSERT INTO utilisateur (nom, prenom, telephone) VALUES (?, ?, ?)',
          [c.nom, c.prenom, c.telephone]
        );
        await pool.query('UPDATE coach SET id_utilisateur = ? WHERE id_coach = ?', [r.insertId, c.id_coach]);
        deplacees++;
      }
    }
    console.log(`${deplacees} fiche(s) reliée(s) à une ligne utilisateur.`);

    /// --------------------------------------------------------
    /// PHASE 2b : le lien de connexion passe sur la table
    /// utilisateur : on recopie adherent.id_compte / coach.id_compte
    /// dans utilisateur.id_compte (avant de supprimer les colonnes)
    /// --------------------------------------------------------
    if (await colonneExiste('adherent', 'id_compte')) {
      await pool.query(`
        UPDATE utilisateur u
        INNER JOIN adherent a ON a.id_utilisateur = u.id_utilisateur
        SET u.id_compte = a.id_compte
        WHERE u.id_compte IS NULL AND a.id_compte IS NOT NULL`);
      await pool.query(`
        UPDATE utilisateur u
        INNER JOIN coach co ON co.id_utilisateur = u.id_utilisateur
        SET u.id_compte = co.id_compte
        WHERE u.id_compte IS NULL AND co.id_compte IS NOT NULL`);
      console.log('Liens compte recopiés dans utilisateur.id_compte.');
    }

    /// --------------------------------------------------------
    /// PHASE 3 : supprimer les colonnes d'identité dupliquées
    /// et l'ancien lien id_compte des fiches (le lien de
    /// connexion vit désormais dans utilisateur.id_compte)
    /// --------------------------------------------------------
    const suppressions = [
      'ALTER TABLE adherent DROP COLUMN nom',
      'ALTER TABLE adherent DROP COLUMN prenom',
      'ALTER TABLE adherent DROP COLUMN date_naissance',
      'ALTER TABLE adherent DROP COLUMN adresse',
      'ALTER TABLE adherent DROP COLUMN telephone',
      'ALTER TABLE adherent DROP COLUMN sexe',
      'ALTER TABLE coach DROP COLUMN nom',
      'ALTER TABLE coach DROP COLUMN prenom',
      'ALTER TABLE coach DROP COLUMN telephone',
      /// ancien lien compte : contrainte, index unique, puis colonne
      'ALTER TABLE adherent DROP FOREIGN KEY fk_adherent_compte',
      'ALTER TABLE adherent DROP INDEX uq_adherent_compte',
      'ALTER TABLE adherent DROP COLUMN id_compte',
      'ALTER TABLE coach DROP FOREIGN KEY fk_coach_compte',
      'ALTER TABLE coach DROP INDEX uq_coach_compte',
      'ALTER TABLE coach DROP COLUMN id_compte'
    ];
    let supprimees = 0;
    for (const requete of suppressions) {
      try {
        await pool.query(requete);
        supprimees++;
      } catch (err) {
        if (err.errno !== 1091) throw err; // 1091 = colonne déjà supprimée
      }
    }
    console.log(`${supprimees} colonne(s) dupliquée(s) supprimée(s).`);

    const [roles] = await pool.query('SELECT * FROM role');
    console.log('Rôles :', JSON.stringify(roles));
    const [comptes] = await pool.query('SELECT c.id_compte, c.EMAIL, r.nom AS role FROM compte c LEFT JOIN role r ON r.id_role = c.id_role');
    console.log('Comptes :', JSON.stringify(comptes, null, 1));
    const [utilisateurs] = await pool.query('SELECT COUNT(*) AS total FROM utilisateur');
    console.log('Utilisateurs :', utilisateurs[0].total);
  } catch (err) {
    console.error('ERREUR migration :', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
