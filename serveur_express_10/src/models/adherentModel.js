const pool = require('../config/db.js');
const utilisateurModel = require('./utilisateurModel.js');

/// ============================================================
/// ADHERENT : fiche métier d'une personne.
/// L'identité (nom, prénom, date_naissance, adresse, téléphone,
/// sexe) ET le lien de connexion au compte (id_compte) vivent
/// dans la table UTILISATEUR, reliée par id_utilisateur.
/// ============================================================

/// Colonnes fusionnées adherent + utilisateur (même forme de
/// résultat que l'ancienne table adherent)
const COLONNES_FUSIONNEES = `
    a.id_adherent, a.id_abonnement, u.id_compte, a.id_utilisateur,
    a.contrat, a.imc, a.poids, a.date_creation,
    u.nom, u.prenom, u.date_naissance, u.adresse, u.telephone, u.sexe`;

async function findAll() {
    const [rows] = await pool.query(`
        SELECT ${COLONNES_FUSIONNEES}
        FROM adherent a
        INNER JOIN utilisateur u ON u.id_utilisateur = a.id_utilisateur
        ORDER BY a.id_adherent`);

    return rows;
}

async function findById(id) {
    const [rows] = await pool.query(`
        SELECT ${COLONNES_FUSIONNEES}
        FROM adherent a
        INNER JOIN utilisateur u ON u.id_utilisateur = a.id_utilisateur
        WHERE a.id_adherent = ?`,
        [id]);

    return rows[0] ?? null;
}

/// Chercher la fiche adhérent liée à un compte (utilisateur.id_compte)
async function findByIdCompte(id_compte) {
    const [rows] = await pool.query(`
        SELECT ${COLONNES_FUSIONNEES}
        FROM adherent a
        INNER JOIN utilisateur u ON u.id_utilisateur = a.id_utilisateur
        WHERE u.id_compte = ?`,
        [id_compte]);

    return rows[0] ?? null;
}

async function createAdherent({nom, prenom, date_naissance, adresse, telephone, sexe, contrat}) {
    /// 1. Créer la ligne d'identité
    const idUtilisateur = await utilisateurModel.create({nom, prenom, date_naissance, adresse, telephone, sexe});

    /// 2. Créer la fiche adhérent reliée à cette identité
    const [result] = await pool.query(`
        INSERT INTO adherent (id_utilisateur, contrat)
        VALUES (?, ?)`,
        [idUtilisateur, contrat]);

    return {
        id: Number(result.insertId),
        nom,
        prenom
    };
}

async function update(id, {nom, prenom, date_naissance, adresse, telephone, sexe, contrat}) {
    /// 1. Mettre à jour l'identité (table utilisateur)
    const adherent = await findById(id);
    if (!adherent) return 0;

    await utilisateurModel.update(adherent.id_utilisateur, {nom, prenom, date_naissance, adresse, telephone, sexe});

    /// 2. Mettre à jour la fiche métier
    const [result] = await pool.query(`
        UPDATE adherent
        SET contrat = ?
        WHERE id_adherent = ?`,
        [contrat, id]);

    return result.affectedRows;
}

async function remove(id) {
    /// Supprimer la fiche puis son identité orpheline
    const adherent = await findById(id);
    if (!adherent) return 0;

    const [result] = await pool.query(`
        DELETE FROM adherent
        WHERE id_adherent = ?`, [id]);

    if (adherent.id_utilisateur) await utilisateurModel.remove(adherent.id_utilisateur);

    return result.affectedRows;
}

module.exports = {
    findAll,
    findById,
    findByIdCompte,
    createAdherent,
    update,
    remove
}
