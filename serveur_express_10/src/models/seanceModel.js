const pool = require('../config/db');

///Sélectionnner une séance par son id
async function findById(id){
    const [rows] = await pool.query(`
        select * from seance
        where id_seance = ?`,
        [id]);
    
    return rows[0] ?? null;
}

///récupérer toutes les séances
async function getAllSeances(){
    const [rows] = await pool.query(`
        select * from seance`);

    return rows;
}

///Créer une séance
async function createSeance({date_seance, heure_debut, heure_fin, nb_max_participant, id_coach, id_salle}){
    const result = await pool.query(`
        INSERT INTO seance (date_seance, heure_debut, heure_fin, nb_max_participant, id_coach, id_salle)
        VALUES (?, ?, ?, ?, ?, ?)`,
    [date_seance, heure_debut, heure_fin, nb_max_participant, id_coach, id_salle])

    return {
        id: Number(result[0].insertId),
        date_seance,
        heure_debut,
        heure_fin
    };
}

///Nombre d'inscrits à une séance
async function getNbInscrits(id_seance){
    const [rows] = await pool.query(`
        select count(*) as nb
        from participation
        where id_seance = ?`,
        [id_seance]);

    return Number(rows[0].nb);
}

module.exports = {
    createSeance,
    getAllSeances,
    findById,
    getNbInscrits
}

