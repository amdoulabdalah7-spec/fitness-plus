const express = require('express');
const router = express.Router();
const abonnementController = require('../controllers/abonnementController')
const { authenticate, requireRole } = require('../middlewares/auth.js');

/// ---- ROUTE PUBLIQUE ----
// GET /abonnements - catalogue des abonnements (accessible sans connexion)
router.get('/', abonnementController.getAllAbonnement);

/// ---- ROUTE PROTÉGÉE PAR RÔLE (admin) ----
// POST /abonnements
router.post('/', authenticate, requireRole('admin'), abonnementController.createAbonnement);

module.exports = router;
