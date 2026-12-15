const express = require('express');
const router = express.Router();
const coachController = require('../controllers/coachController.js');
const validateId = require('../middlewares/validateId.js');
const { authenticate, requireRole } = require('../middlewares/auth.js');

/// ---- ROUTES PUBLIQUES ----
// GET /coachs - annuaire des coachs (accessible sans connexion)
router.get('/', coachController.getAllCoachs);

// GET /coachs/:id - détail d'un coach (accessible sans connexion)
router.get('/:id', validateId, coachController.getCoachById);

/// ---- ROUTE PROTÉGÉE PAR RÔLE (admin) ----
// POST /coachs
router.post('/', authenticate, requireRole('admin'), coachController.createCoach);

/// ---- ROUTE PROTÉGÉE PAR RÔLE (admin) ----
// PUT /coachs/:id
router.put('/:id', authenticate, requireRole('admin'), validateId, coachController.updateCoach);

/// ---- ROUTE PROTÉGÉE PAR RÔLE (admin) ----
// DELETE /coachs/:id
router.delete('/:id', authenticate, requireRole('admin'), validateId, coachController.deleteCoach);

module.exports = router;
