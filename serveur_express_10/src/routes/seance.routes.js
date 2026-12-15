const express = require('express');
const router = express.Router();
const seanceController = require('../controllers/seanceController');
const validateId = require('../middlewares/validateId.js');
const { authenticate, requireRole, requireDroit } = require('../middlewares/auth.js');

/// ---- ROUTE PUBLIQUE ----
// GET /seances - planning des séances (accessible sans connexion)
router.get('/', seanceController.getAllSeances);

/// ---- ROUTE PROTÉGÉE PAR RÔLE + PAR DROIT (coach/admin, droit seance.creer) ----
// POST /seances - seul un coach ou un admin crée une séance
router.post('/', authenticate, requireRole('coach', 'admin'), requireDroit('seance.creer'), seanceController.createSeance);

/// ---- ROUTE PROTÉGÉE PAR RÔLE (coach ou admin) ----
// GET /seances/:id/participants - liste des inscrits d'une séance (appel / présences)
router.get('/:id/participants', authenticate, requireRole('coach', 'admin'), validateId, seanceController.getParticipantsSeance);

module.exports = router;
