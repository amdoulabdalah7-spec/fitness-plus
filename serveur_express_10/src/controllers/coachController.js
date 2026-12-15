const coachModel = require('../models/coachModel.js');

// GET all coachs
const getAllCoachs = async (req, res) => {
    try{
        const coachs = await coachModel.getAll();
        res.json(coachs);
    }
    catch(err){
        console.log(err);
        res.status(500).json({
            message : 'Erreur serveur',
            error : err.message
        });
    }
}

const getCoachById = async (req, res) => {
    try{
        
        const coach = await coachModel.findById(req.validateId);
        if (!coach){
            return res.status(404).json({message: 'coach introuvable'});
        }   

        res.status(200).json(coach);
    }
    catch(err){
        console.log(err);
        return res.status(500).json({
            message : 'Erreur interne du serveur',
            error: err.message
        })
    }

};


// POST create new coach
const createCoach = async (req, res) => {
    try{
        const { nom, prenom, specialite, telephone } = req.body;
        if (!nom || !prenom || !specialite || !telephone){
            return res.status(400).json({message: 'champs obligatoires manquants'});
        }

        const coach = await coachModel.create({nom, prenom, specialite, telephone});
        res.status(201).json(coach);
    }
    catch(err){
        console.log(err);
        res.status(500).json({
            message: 'Erreur serveur',
            error: err.message
        });
    }
};


// PUT update coach by ID
const updateCoach = async (req, res) => {
    try{
        const { nom, prenom, specialite, telephone } = req.body;
        const affectedRows = await coachModel.update(req.validateId, {nom, prenom, specialite, telephone});
        if (affectedRows === 0) {
            return res.status(404).json({message: 'Coach not found'});
        }
        res.json({message: 'Coach mis à jour avec succès'});
    }
    catch(err){
        console.log(err);
        res.status(500).json({
            message: 'Erreur serveur',
            error: err.message
        });
    }
};


// DELETE coach by ID
const deleteCoach = async (req, res) => {
    try{
        const affectedRows = await coachModel.remove(req.validateId);
        if (affectedRows === 0) {
            return res.status(404).json({message: 'Coach not found'});
        }
        res.json({message: 'Coach supprimé avec succès'});
    }
    catch(err){
        console.log(err);
        res.status(500).json({
            message: 'Erreur serveur',
            error: err.message
        });
    }
};

module.exports = {
    getAllCoachs,
    getCoachById,
    createCoach,
    updateCoach,
    deleteCoach
}
