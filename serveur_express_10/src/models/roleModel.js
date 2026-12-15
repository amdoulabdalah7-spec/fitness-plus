const pool = require('../config/db.js');

/// Récupérer tous les rôles
async function findAll() {
    const [rows] = await pool.query('SELECT * FROM role ORDER BY id_role');
    return rows;
}

/// Récupérer un rôle par son nom
async function findByNom(nom) {
    const [rows] = await pool.query('SELECT * FROM role WHERE nom = ?', [nom]);
    return rows[0] ?? null;
}

/// Récupérer tous les droits d'un rôle (via la table role_droit)
async function findDroitsByIdRole(id_role) {
    const [rows] = await pool.query(`
        SELECT d.id_droit, d.libelle
        FROM droit d
        INNER JOIN role_droit rd ON rd.id_droit = d.id_droit
        WHERE rd.id_role = ?`,
        [id_role]);
    return rows;
}

/// Vérifier si un rôle possède un droit donné (ex. 'adherent.supprimer')
async function roleAPourDroit(id_role, libelle) {
    const [rows] = await pool.query(`
        SELECT 1
        FROM role_droit rd
        INNER JOIN droit d ON d.id_droit = rd.id_droit
        WHERE rd.id_role = ? AND d.libelle = ?
        LIMIT 1`,
        [id_role, libelle]);
    return rows.length > 0;
}

module.exports = { findAll, findByNom, findDroitsByIdRole, roleAPourDroit };
