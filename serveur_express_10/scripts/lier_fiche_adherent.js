/// Lien le compte adherent existant (amdoulabdallah7@gmail.com) a sa fiche :
/// 1. cree la ligne d'identite dans utilisateur
/// 2. cree la fiche adherent
/// 3. relie le compte via utilisateur.id_compte (le seul lien du schema)
require('dotenv').config();
const pool = require('../src/config/db.js');

const ID_COMPTE = 1; // amdoulabdallah7@gmail.com, role adherent

(async () => {
    /// Si une fiche est deja liee a ce compte, on n'agit pas
    const [dejaLie] = await pool.query(
        'SELECT id_utilisateur FROM utilisateur WHERE id_compte = ?', [ID_COMPTE]);
    if (dejaLie.length > 0) {
        console.log('Compte deja lie a lutilisateur', dejaLie[0].id_utilisateur);
        process.exit(0);
    }

    /// 1. Ligne d'identite
    const [insU] = await pool.query(
        'INSERT INTO utilisateur (nom, prenom, telephone, sexe) VALUES (?, ?, ?, ?)',
        ['Abdallah', 'Amadou', '0600000000', 1]);
    const idUtilisateur = insU.insertId;

    /// 2. Fiche adherent (contrat 1 par defaut, comme les autres fiches)
    const [insA] = await pool.query(
        'INSERT INTO adherent (id_utilisateur, contrat) VALUES (?, ?)',
        [idUtilisateur, 1]);

    /// 3. Le lien compte <-> fiche vit dans utilisateur.id_compte
    await pool.query('UPDATE utilisateur SET id_compte = ? WHERE id_utilisateur = ?',
        [ID_COMPTE, idUtilisateur]);

    console.log('Fiche adherent', insA.insertId, 'creee (utilisateur', idUtilisateur, ') et liee au compte', ID_COMPTE);

    const [verif] = await pool.query(`
        SELECT a.id_adherent, u.nom, u.prenom, u.id_compte
        FROM adherent a JOIN utilisateur u ON u.id_utilisateur = a.id_utilisateur
        WHERE u.id_compte = ?`, [ID_COMPTE]);
    console.table(verif);
    process.exit(0);
})().catch(err => { console.error('ERREUR:', err.message); process.exit(1); });
