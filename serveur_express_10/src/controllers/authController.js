const authService = require('../services/authService');
const roleModel = require('../models/roleModel');
const adherentModel = require('../models/adherentModel');
const coachModel = require('../models/coachModel');

const createCompte = async (req, res, next) =>{
    try{
        ///POST /auth/register : la création libre ne donne AUCUN rôle.
        ///Le rôle sera attribué quand on reliéra le compte à une fiche
        ///adherent ou coach (POST /auth/register/adherent/:id ou /coach/:id)
        const result = await authService.createAccount(req.body);
        if(!result.success){
            if (result.error == 'EMAIL_UTILISE'){
                return res.status(409).json({message: 'Email déjà utilisé' });
            }
        }

        return res.status(201).json(result.data);
    }
    catch(err){
        next(err);
    }
}

//Créer un compte pour un adhérent
const createCompteAdherent = async (req, res, next) => {
    try{
        const result = await authService.createAccountAdherent(req.validateId, req.body);
        if(!result.success){
            if (result.error == 'EMAIL_UTILISE'){
                return res.status(409).json({message: 'Email déjà utilisé' });
            }
        }

        return res.status(201).json(result.data);
    }
    catch(err){
        next(err);
    }
}

//Créer un compte pour un coach
const createCompteCoach = async (req, res, next) => {
    try{
        const result = await authService.createAccountCoach(req.validateId, req.body);
        if(!result.success){
            if (result.error == 'EMAIL_UTILISE'){
                return res.status(409).json({message: 'Email déjà utilisé' });
            }
        }

        return res.status(201).json(result.data);
    }
    catch(err){
        next(err);
    }
}

async function login(req, res, next) {
    try {
        const { email, password } = req.body;
        const result = await authService.Login(email, password);
        return res.json(result);
    } catch (err) {
        next(err);
    }
}

///GET /auth/me - route protégée : renvoie le compte connecté + ses droits
async function me(req, res, next) {
    try {
        const compte = await authService.findByEmailById(req.auth.id_compte);
        if (!compte) {
            return res.status(404).json({message: 'Compte introuvable'});
        }

        ///Droits du rôle associés au compte (table role_droit / droit)
        const droits = compte.id_role
            ? await roleModel.findDroitsByIdRole(compte.id_role)
            : [];

        ///Fiche liée au compte (via utilisateur.id_compte) : permet au front
        ///de savoir quel adhérent / coach est connecté
        const [adherent, coach] = await Promise.all([
            adherentModel.findByIdCompte(compte.id_compte),
            coachModel.findByIdCompte(compte.id_compte)
        ]);
        const fiche = adherent || coach;

        return res.json({
            id_compte: compte.id_compte,
            email: compte.EMAIL,
            role: compte.role,
            droits: droits.map(d => d.libelle),
            id_adherent: adherent ? adherent.id_adherent : null,
            id_coach: coach ? coach.id_coach : null,
            nom: fiche ? fiche.nom : null,
            prenom: fiche ? fiche.prenom : null
        });
    } catch (err) {
        next(err);
    }
}

///GET /auth/comptes/non-lies (admin) - comptes reliés à aucune fiche
async function comptesNonLies(req, res, next) {
    try {
        const comptes = await authService.findComptesNonLies();
        return res.json(comptes);
    } catch (err) {
        next(err);
    }
}

///PUT /auth/lier/adherent/:id et /auth/lier/coach/:id (admin)
///body : { id_compte } - relie un compte existant à la fiche
function lierCompte(typeFiche) {
    return async (req, res, next) => {
        try {
            const id_compte = Number(req.body?.id_compte);
            if (!Number.isSafeInteger(id_compte) || id_compte <= 0) {
                return res.status(400).json({message: 'id_compte invalide'});
            }

            const result = await authService.lierCompteFiche(typeFiche, req.validateId, id_compte);
            if (!result.success) {
                if (result.error == 'COMPTE_INTROUVABLE') return res.status(404).json({message: 'Compte introuvable'});
                if (result.error == 'FICHE_INTROUVABLE') return res.status(404).json({message: `Fiche ${typeFiche} introuvable`});
                if (result.error == 'COMPTE_DEJA_LIE') return res.status(409).json({message: 'Ce compte est déjà relié à une fiche'});
                if (result.error == 'FICHE_DEJA_LIEE') return res.status(409).json({message: 'Cette fiche possède déjà un compte'});
            }

            return res.status(200).json(result.data);
        } catch (err) {
            next(err);
        }
    };
}

const lierCompteAdherent = lierCompte('adherent');
const lierCompteCoach = lierCompte('coach');

module.exports = {
    comptesNonLies,
    lierCompteAdherent,
    lierCompteCoach,
    createCompte,
    createCompteAdherent,
    createCompteCoach,
    login,
    me
}
