const db = require('../config/db.js');
const adherentModel = require('../models/adherentModel.js');
const adherentService = require('../services/adherentService.js');
const participationModel = require('../models/participationModel.js');


// GET all adherents
const getAllAdherents = async (req, res, next) => {
   
    try{
        const adherents = await adherentModel.findAll();
        res.json(adherents);
    }
    catch(err){
        next(err);
    }
   
};

// GET adherent by ID
const getAdherentById = async (req, res, next) => {
    try{
       
        const adherent = await adherentModel.findById(req.validateId);
        if (!adherent){
            return res.status(404).json({message: 'Adhérent introuvable'});
        }   

        res.status(200).json(adherent);
    }
    catch(err){
       next(err);
    }

};

// POST create new adherent
const createAdherent = async (req, res, next) => {
    try{
        const result = await adherentService.createAdherent(req.body);
        if(!result.success){
            if (result.error === 'EMAIL_UTILISE'){
                return res.status(409).json({message : 'Email utilisé'});
            }
        }

        return res.status(201).json(result.data);
    }
    catch(err){
       next(err);
    }
};

// PUT update adherent by ID
const updateAdherent = async (req, res, next) => {
    try{
         const result = await adherentService.updateAdherent(req.validateId, req.body);

        if(!result.success){
            if (result.error == 'EMAIL_UTILISE') return res.status(409).json({message : 'Mail déjà utilisé'});
            if (result.error == 'INTROUVABLE') return res.status(404).json({message : 'Adherent introuvable'});
        }

        return res.status(200).json({message: 'adherent mis à jour'});
    }
    catch(err){
        next(err);
    }
};

// DELETE adherent by ID
const deleteAdherent = async (req, res, next) => {
    try{
        const result = await adherentService.deleteAdherent(req.validateId);
        if(!result.success){
            if (result.error == 'INTROUVABLE') return res.status(404).json({message: 'Adhérent introuvable'});
            return res.status(500).json({message: 'La suppression a échoué'});
        }

        res.status(200).json({message: 'Adhérent supprimé'});
    }
    catch(err){
        next(err);
    }
};

// GET /adherents/:id/participations - toutes les séances auxquelles l'adhérent est inscrit
const getParticipationsAdherent = async (req, res, next) => {
    try{
        const adherent = await adherentModel.findById(req.validateId);
        if (!adherent) return res.status(404).json({message: 'Adhérent introuvable'});

        const participations = await participationModel.getParticipationsAdherent(req.validateId);
        res.status(200).json(participations);
    }
    catch(err){
        next(err);
    }
};

module.exports = {
  getAllAdherents,
  getAdherentById,
  createAdherent,
  updateAdherent,
  deleteAdherent,
  getParticipationsAdherent
};  