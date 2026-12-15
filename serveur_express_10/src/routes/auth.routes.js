const express = require('express');
const router = express.Router();
const validateRegister = require('../middlewares/validateRegister')
const validateLogin = require('../middlewares/validateLogin');
const validateId = require('../middlewares/validateId');
const { authenticate, requireRole } = require('../middlewares/auth.js');
const authController = require('../controllers/authController');

/// ---- ROUTE PUBLIQUE ----
//POST /auth/login - tout le monde peut se connecter (adhérent ou coach)
router.post('/login', validateLogin, authController.login);

/// ---- ROUTE PUBLIQUE ----
//POST /auth/register - création libre de compte (SANS rôle :
//le rôle sera attribué quand le compte sera relié à une fiche)
router.post('/register', validateRegister, authController.createCompte);

/// ---- ROUTE PROTÉGÉE (être connecté suffit) ----
//GET /auth/me - renvoie le compte connecté, son rôle et ses droits
router.get('/me', authenticate, authController.me);

/// ---- ROUTE PROTÉGÉE PAR RÔLE (admin) ----
//POST /auth/register/adherent/:id - admin crée le compte d'un adhérent existant
router.post('/register/adherent/:id', authenticate, requireRole('admin'), validateId, validateRegister, authController.createCompteAdherent);

/// ---- ROUTE PROTÉGÉE PAR RÔLE (admin) ----
//POST /auth/register/coach/:id - admin crée le compte d'un coach existant
router.post('/register/coach/:id', authenticate, requireRole('admin'), validateId, validateRegister, authController.createCompteCoach);

/// ---- ROUTE PROTÉGÉE PAR RÔLE (admin) ----
//GET /auth/comptes/non-lies - comptes créés mais reliés à aucune fiche
router.get('/comptes/non-lies', authenticate, requireRole('admin'), authController.comptesNonLies);

/// ---- ROUTES PROTÉGÉES PAR RÔLE (admin) ----
//PUT /auth/lier/adherent/:id - relie un compte EXISTANT (body: { id_compte }) à une fiche adhérent
router.put('/lier/adherent/:id', authenticate, requireRole('admin'), validateId, authController.lierCompteAdherent);
//PUT /auth/lier/coach/:id - relie un compte EXISTANT (body: { id_compte }) à une fiche coach
router.put('/lier/coach/:id', authenticate, requireRole('admin'), validateId, authController.lierCompteCoach);

module.exports = router;
