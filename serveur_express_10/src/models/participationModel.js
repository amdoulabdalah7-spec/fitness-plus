const pool = require('../config/db');

async function getParticipationAdherent(id_adherent, id_seance){
    const [rows] = await pool.query(`
        select * from participation
        where id_adherent = ? and id_seance = ?`,
        [id_adherent, id_seance]);

    return rows[0] ?? null;
}

async function deleteSeanceAdherent(id){
    const [result] = await pool.query(`
        delete from participation
        where id_adherent = ?`,
        [id]);
    
    return result.affectedRows;
}

///vérifier si l'adherent s'est déjà inscrit à la sééance
async function getAdherentSeance(id_adherent, id_seance){
    const [rows] = await pool.query(`
        select * from adherent a
        inner join participation p on p.id_adherent = a.id_adherent
        where p.id_seance = ? and a.id_adherent = ?`,
        [id_seance, id_adherent]);
    return rows[0] ?? null;
}

//inscrire un adherent à une séance
async function inscrireAdherent({id_seance, id_adherent, present}){
    await pool.query(`
        INSERT INTO participation
        (id_seance, id_adherent, present)
        VALUES(?, ?, ?)`,
        [id_seance, id_adherent, present ?? 0]);

    return {
        id_adherent,
        id_seance,
        present
    };
}

//annuler inscription
async function annulerInscription(id_adherent, id_seance){
    const [result] = await pool.query(`
         delete from participation
        where id_adherent = ? and id_seance = ?`,
        [id_adherent, id_seance]);
    
    return result.affectedRows;
}

//mettre à jour la présence
async function enregistrerPresence(id_adherent, id_seance){
    const [result] = await pool.query(`
        update participation
        set present = 1
        where id_adherent = ? and id_seance = ?`,
        [id_adherent, id_seance]);

    return result.affectedRows;
}

///Liste des inscrits d'une séance (avec leur identité)
async function getParticipantsSeance(id_seance){
    const [rows] = await pool.query(`
        SELECT p.id_adherent, p.id_seance, p.present,
               u.nom, u.prenom, u.telephone
        FROM participation p
        INNER JOIN adherent a ON a.id_adherent = p.id_adherent
        INNER JOIN utilisateur u ON u.id_utilisateur = a.id_utilisateur
        WHERE p.id_seance = ?
        ORDER BY u.nom, u.prenom`,
        [id_seance]);

    return rows;
}

///Toutes les participations d'un adhérent (avec les infos de la séance)
async function getParticipationsAdherent(id_adherent){
    const [rows] = await pool.query(`
        SELECT p.id_seance, p.id_adherent, p.present,
               s.date_seance, s.heure_debut, s.heure_fin,
               s.nb_max_participant, s.id_coach, s.id_salle
        FROM participation p
        INNER JOIN seance s ON s.id_seance = p.id_seance
        WHERE p.id_adherent = ?
        ORDER BY s.date_seance DESC, s.heure_debut DESC`,
        [id_adherent]);

    return rows;
}

module.exports = {
    getParticipantsSeance,
    getParticipationsAdherent,
    deleteSeanceAdherent,
    getAdherentSeance,
    inscrireAdherent,
    getParticipationAdherent,
    annulerInscription,
    enregistrerPresence
}