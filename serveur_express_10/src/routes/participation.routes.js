const express = require('express');
const router = express.Router();
const participationController = require('../controllers/participationController');
const { authenticate, requireRole, requireDroit, verifierIdentiteAdherent, forcerIdentiteAdherent } = require('../middlewares/auth.js');

/// ---- ROUTE PROTÉGÉE (vérifie l'identité) ----
// GET /participations/:id_adherent/:id_seance
// l'adhérent consulte SA participation ; coach/admin consultent n'importe laquelle
router.get('/:id_adherent/:id_seance',
    authenticate,
    verifierIdentiteAdherent('id_adherent'),
    participationController.getParticipationAdherent);

/// ---- ROUTE PROTÉGÉE (vérifie l'identité) ----
// POST /participations - un adhérent s'inscrit en son nom (id_forcé côté serveur) ;
// coach/admin inscrivent n'importe quel adhérent
router.post('/', authenticate, forcerIdentiteAdherent, participationController.inscrireAdherent);

/// ---- ROUTE PROTÉGÉE (vérifie l'identité) ----
// DELETE /participations/:id_adherent/:id_seance - annuler sa propre inscription
router.delete('/:id_adherent/:id_seance',
    authenticate,
    verifierIdentiteAdherent('id_adherent'),
    participationController.annulerInscription);

/// ---- ROUTE PROTÉGÉE PAR RÔLE + PAR DROIT (coach/admin, droit presence.enregistrer) ----
// PUT /participations/:id_adherent/:id_seance - enregistrer la présence d'un adhérent
router.put('/:id_adherent/:id_seance',
    authenticate,
    requireRole('coach', 'admin'),
    requireDroit('presence.enregistrer'),
    participationController.enregistrerPresence);

module.exports = router;
