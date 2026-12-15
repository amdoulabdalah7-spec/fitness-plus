const express = require('express');
const router = express.Router();
const adherentController = require('../controllers/adherentController.js');
const validateId = require('../middlewares/validateId.js');
const validateAdherentBody = require('../middlewares/validateAdherentBody.js');
const { authenticate, requireRole, requireDroit, verifierIdentiteAdherent } = require('../middlewares/auth.js');


/// ---- ROUTE PROTÉGÉE PAR RÔLE (coach ou admin) ----
// GET /adherents - liste des adhérents (réservée au staff)
router.get('/', authenticate, requireRole('coach', 'admin'), adherentController.getAllAdherents);

/// ---- ROUTE PROTÉGÉE (vérifie l'identité) ----
// GET /adherents/:id - un adhérent consulte SA fiche ; coach/admin consultent n'importe laquelle
router.get('/:id', authenticate, validateId, verifierIdentiteAdherent('id'), adherentController.getAdherentById);

/// ---- ROUTE PROTÉGÉE (vérifie l'identité) ----
// GET /adherents/:id/participations - un adhérent consulte SES séances ; coach/admin celles de n'importe qui
router.get('/:id/participations', authenticate, validateId, verifierIdentiteAdherent('id'), adherentController.getParticipationsAdherent);

/// ---- ROUTE PROTÉGÉE PAR RÔLE (admin) ----
// POST /adherents - création d'une fiche adhérent par l'admin
router.post('/', authenticate, requireRole('admin'), validateAdherentBody, adherentController.createAdherent);

/// ---- ROUTE PROTÉGÉE (vérifie l'identité) ----
// PUT /adherents/:id - "modifiez ses informations personnelles" : soi-même, ou coach/admin
router.put('/:id', authenticate, validateId, verifierIdentiteAdherent('id'), validateAdherentBody, adherentController.updateAdherent);

/// ---- ROUTE PROTÉGÉE PAR RÔLE + PAR DROIT (admin, droit adherent.supprimer) ----
// DELETE /adherents/:id
router.delete('/:id', authenticate, requireRole('admin'), requireDroit('adherent.supprimer'), validateId, adherentController.deleteAdherent);

module.exports = router;
