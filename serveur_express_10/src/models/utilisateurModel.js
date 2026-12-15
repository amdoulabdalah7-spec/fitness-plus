const pool = require('../config/db.js');

/// ============================================================
/// UTILISATEUR : identité d'une personne (nom, prénom, ...).
/// Une ligne par personne, partagée par sa fiche adherent
/// et/ou coach (liaison par adherent.id_utilisateur /
/// coach.id_utilisateur).
/// ============================================================

async function create({nom, prenom, date_naissance = null, adresse = null, telephone = null, sexe = null}) {
    const [result] = await pool.query(`
        INSERT INTO utilisateur (nom, prenom, date_naissance, adresse, telephone, sexe)
        VALUES (?, ?, ?, ?, ?, ?)`,
        [nom, prenom, date_naissance, adresse, telephone, sexe]);

    return Number(result.insertId);
}

async function update(id_utilisateur, {nom, prenom, date_naissance = null, adresse = null, telephone = null, sexe = null}) {
    const [result] = await pool.query(`
        UPDATE utilisateur
        SET nom = ?, prenom = ?, date_naissance = ?, adresse = ?, telephone = ?, sexe = ?
        WHERE id_utilisateur = ?`,
        [nom, prenom, date_naissance, adresse, telephone, sexe, id_utilisateur]);

    return result.affectedRows;
}

async function remove(id_utilisateur) {
    const [result] = await pool.query(`
        DELETE FROM utilisateur
        WHERE id_utilisateur = ?`,
        [id_utilisateur]);

    return result.affectedRows;
}

module.exports = { create, update, remove };
