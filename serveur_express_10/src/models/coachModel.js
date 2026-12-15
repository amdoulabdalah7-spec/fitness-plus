const pool = require('../config/db.js');
const utilisateurModel = require('./utilisateurModel.js');

/// ============================================================
/// COACH : fiche métier d'une personne.
/// L'identité (nom, prénom, téléphone) ET le lien de connexion
/// au compte (id_compte) vivent dans la table UTILISATEUR,
/// reliée par id_utilisateur.
/// ============================================================

const COLONNES_FUSIONNEES = `
    c.id_coach, c.specialite, u.id_compte, c.id_utilisateur,
    u.nom, u.prenom, u.telephone`;

///Chercher un coach par son ID
async function findById(id) {
    const [rows] = await pool.query(`
        SELECT ${COLONNES_FUSIONNEES}
        FROM coach c
        INNER JOIN utilisateur u ON u.id_utilisateur = c.id_utilisateur
        WHERE c.id_coach = ?`,
        [id]);

    return rows[0] ?? null;
}

///Chercher la fiche coach liée à un compte (utilisateur.id_compte)
async function findByIdCompte(id_compte) {
    const [rows] = await pool.query(`
        SELECT ${COLONNES_FUSIONNEES}
        FROM coach c
        INNER JOIN utilisateur u ON u.id_utilisateur = c.id_utilisateur
        WHERE u.id_compte = ?`,
        [id_compte]);

    return rows[0] ?? null;
}

///Chercher seance animée par un coach à la même date
async function findSeanceCoachByDate(id_coach, date_seance, heure_debut, heure_fin) {
    const [rows] = await pool.query(`
        SELECT u.nom, u.prenom, s.date_seance, s.heure_debut, s.heure_fin
        FROM coach c
        INNER JOIN utilisateur u ON u.id_utilisateur = c.id_utilisateur
        INNER JOIN seance s ON s.id_coach = c.id_coach
        WHERE c.id_coach = ?
        AND s.date_seance = ?
        AND s.heure_debut between ? and ?`,
        [id_coach, date_seance, heure_debut, heure_fin]);

    return rows[0] ?? null;
}

async function getAll() {
    const [rows] = await pool.query(`
        SELECT ${COLONNES_FUSIONNEES}
        FROM coach c
        INNER JOIN utilisateur u ON u.id_utilisateur = c.id_utilisateur
        ORDER BY c.id_coach`);

    return rows;
}

async function create({nom, prenom, specialite, telephone}) {
    /// 1. Créer la ligne d'identité
    const idUtilisateur = await utilisateurModel.create({nom, prenom, telephone});

    /// 2. Créer la fiche coach reliée à cette identité
    const [result] = await pool.query(`
        INSERT INTO coach (specialite, id_utilisateur)
        VALUES (?, ?)`,
        [specialite, idUtilisateur]);

    return {
        id: Number(result.insertId),
        nom,
        prenom,
    };
}

async function update(id_coach, {nom, prenom, specialite, telephone}) {
    /// 1. Mettre à jour l'identité (table utilisateur)
    const coach = await findById(id_coach);
    if (!coach) return 0;

    await utilisateurModel.update(coach.id_utilisateur, {nom, prenom, telephone});

    /// 2. Mettre à jour la fiche métier
    const [result] = await pool.query(`
        UPDATE coach
        SET specialite = ?
        WHERE id_coach = ?`,
        [specialite, id_coach]);

    return result.affectedRows;
}

async function remove(id_coach) {
    /// Supprimer la fiche puis son identité orpheline
    const coach = await findById(id_coach);
    if (!coach) return 0;

    const [result] = await pool.query(`
        DELETE FROM coach
        WHERE id_coach = ?`, [id_coach]);

    if (coach.id_utilisateur) await utilisateurModel.remove(coach.id_utilisateur);

    return result.affectedRows;
}

module.exports = {
    findById,
    findByIdCompte,
    findSeanceCoachByDate,
    getAll,
    create,
    update,
    remove
}
