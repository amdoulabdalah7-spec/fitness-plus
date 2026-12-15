const pool = require('../config/db.js');

async function findByEmail(email){
    const [rows] = await pool.query(`
        SELECT c.id_compte, c.EMAIL, c.password_hash, c.id_role, r.nom AS role
        FROM compte c
        LEFT JOIN role r ON r.id_role = c.id_role
        WHERE c.EMAIL = ?`,
        [email]);
        return rows[0] ?? null;
 }

async function findById(id_compte){
    const [rows] = await pool.query(`
        SELECT c.id_compte, c.EMAIL, c.id_role, r.nom AS role
        FROM compte c
        LEFT JOIN role r ON r.id_role = c.id_role
        WHERE c.id_compte = ?`,
        [id_compte]);
        return rows[0] ?? null;
}

///Créer un compte SANS rôle : id_role reste NULL tant que le
///compte n'est pas relié à une fiche adherent / coach
async function create({email, password_hash}){
   const [result] = await pool.query(`
        INSERT INTO compte (EMAIL, password_hash)
        VALUES (?, ?)`,
    [email, password_hash])

    return {
        id: Number(result.insertId),
        email,
        id_role: null
    };
}

///Attribuer un rôle à un compte (lien vers la table role)
async function updateRole(id_compte, id_role) {
    const [result] = await pool.query(`
        UPDATE compte
        SET id_role = ?
        where id_compte = ?`,
        [id_role, id_compte]);

    return result.affectedRows;
}

async function updatePassword(email, password_hash) {
    const [result] = await pool.query(`
        UPDATE compte
        SET password_hash = ?
        where EMAIL = ?`,
        [password_hash, email]);
    
        return result.affectedRows;
}///Lier le compte à la fiche d'un adhérent :
///le lien de connexion vit dans utilisateur.id_compte
///(utilisateur est relié à la fiche par adherent.id_utilisateur)
async function updateCompteAdherent(id_compte, id_adherent){
    const [result] = await pool.query(`
        UPDATE utilisateur u
        INNER JOIN adherent a ON a.id_utilisateur = u.id_utilisateur
        SET u.id_compte = ?
        WHERE a.id_adherent = ?`,
        [id_compte, id_adherent]);

    return result.affectedRows;
}

///Lier le compte à la fiche d'un coach (même principe)
async function updateCompteCoach(id_compte, id_coach){
    const [result] = await pool.query(`
        UPDATE utilisateur u
        INNER JOIN coach co ON co.id_utilisateur = u.id_utilisateur
        SET u.id_compte = ?
        WHERE co.id_coach = ?`,
        [id_compte, id_coach]);

    return result.affectedRows;
}

///Identité (utilisateur) déjà reliée à ce compte, ou null
async function findUtilisateurByIdCompte(id_compte){
    const [rows] = await pool.query(`
        SELECT id_utilisateur, nom, prenom
        FROM utilisateur
        WHERE id_compte = ?`,
        [id_compte]);

    return rows[0] ?? null;
}

///Comptes reliés à AUCUNE fiche (ex. créés via POST /auth/register).
///Les comptes admin sont exclus : ils n'ont pas besoin de fiche.
async function findComptesNonLies(){
    const [rows] = await pool.query(`
        SELECT c.id_compte, c.EMAIL AS email, r.nom AS role
        FROM compte c
        LEFT JOIN role r ON r.id_role = c.id_role
        WHERE NOT EXISTS (SELECT 1 FROM utilisateur u WHERE u.id_compte = c.id_compte)
          AND (r.nom IS NULL OR r.nom <> 'admin')
        ORDER BY c.id_compte DESC`);

    return rows;
}

module.exports = {
    findUtilisateurByIdCompte,
    findComptesNonLies,
    create,
    updateRole,
    updatePassword,
    findByEmail,
    findById,
    updateCompteAdherent,
    updateCompteCoach}
