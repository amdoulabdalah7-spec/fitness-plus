const authModel = require('../models/authModel');
const roleModel = require('../models/roleModel');
const bcrypt = require('bcrypt');
const tokenService = require('./tokenService');
const adherentModel = require('../models/adherentModel');
const coachModel = require('../models/coachModel');

/// Créer un compte SANS rôle passé en paramètre.
/// Le rôle est attribué plus tard, quand on relie le compte
/// à une fiche adherent ou coach (voir createAccountAdherent /
/// createAccountCoach). Un compte créé librement par
/// POST /auth/register n'a aucun rôle tant qu'il n'est relié à rien.
async function createAccount(data){
    const {email, password_hash} = data;

    ///Vérifier si le mail existe déjà dans la base
    const existingUser = await authModel.findByEmail(email);
    if (existingUser) {
        return {success: false, error: 'EMAIL_UTILISE'};
    }

    ///créer l'empreinte du mot de passe avant de l'enregistrer dans la base
    const hashedPassword = await bcrypt.hash(password_hash, 10);

    ///Créer le compte dans la base de données (sans rôle)
    const compte = await authModel.create({email, password_hash: hashedPassword});
    return {success: true, data: {...compte, role: null}}
}

/// Lier un compte à une fiche : le rôle est DÉDUIT du type de
/// fiche à laquelle on relie le compte (adherent -> rôle adherent,
/// coach -> rôle coach). Aucun littéral passé par l'appelant.
async function attribuerRoleParFiche(typeFiche, id_compte){
    const role = await roleModel.findByNom(typeFiche);
    if (!role) {
        return {success: false, error: 'ROLE_INCONNU'};
    }
    await authModel.updateRole(id_compte, role.id_role);
    return {success: true, data: role};
}

///Créer un compte pour un adhérent (rôle : adherent)
async function createAccountAdherent(id_adherent, data){
    const result = await createAccount(data);
    if (!result.success) return result;

    ///Mettre à jour le compte de l'adhérent (lien fiche <-> compte)
    await authModel.updateCompteAdherent(result.data.id, id_adherent);

    ///Le rôle est déduit de la fiche liée
    const role = await attribuerRoleParFiche('adherent', result.data.id);

    return {...result, data: {...result.data, role: role.success ? role.data.nom : null}};
}

//Créer un compte pour un coach (rôle : coach)
async function createAccountCoach(id_coach, data){
    const result = await createAccount(data);
    if (!result.success) return result;

    ///Mettre à jour le compte du coach (lien fiche <-> compte)
    await authModel.updateCompteCoach(result.data.id, id_coach);

    ///Le rôle est déduit de la fiche liée
    const role = await attribuerRoleParFiche('coach', result.data.id);

    return {...result, data: {...result.data, role: role.success ? role.data.nom : null}};
}

/// Relier un compte EXISTANT (ex. créé via POST /auth/register) à une
/// fiche adherent ou coach. Le rôle est déduit du type de fiche.
async function lierCompteFiche(typeFiche, idFiche, id_compte){
    const compte = await authModel.findById(id_compte);
    if (!compte) return {success: false, error: 'COMPTE_INTROUVABLE'};

    ///Un compte = une seule personne
    const dejaLie = await authModel.findUtilisateurByIdCompte(id_compte);
    if (dejaLie) return {success: false, error: 'COMPTE_DEJA_LIE'};

    const fiche = typeFiche === 'adherent'
        ? await adherentModel.findById(idFiche)
        : await coachModel.findById(idFiche);
    if (!fiche) return {success: false, error: 'FICHE_INTROUVABLE'};
    if (fiche.id_compte) return {success: false, error: 'FICHE_DEJA_LIEE'};

    if (typeFiche === 'adherent') await authModel.updateCompteAdherent(id_compte, idFiche);
    else await authModel.updateCompteCoach(id_compte, idFiche);

    const role = await attribuerRoleParFiche(typeFiche, id_compte);

    return {
        success: true,
        data: {
            id_compte,
            email: compte.EMAIL,
            role: role.success ? role.data.nom : null,
            [`id_${typeFiche}`]: idFiche
        }
    };
}

async function findComptesNonLies() {
    return authModel.findComptesNonLies();
}

async function updatePassword(email, newPassword) {
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    const {password_hash} = {password_hash: hashedPassword};
    return authModel.updatePassword(email, password_hash);
}

async function findByEmail(email) {
    return authModel.findByEmail(email);
}

///Récupérer un compte par son id (avec rôle)
async function findByEmailById(id_compte) {
    return authModel.findById(id_compte);
}

async function verifyPassword(email, password) {
    const user = await authModel.findByEmail(email);
    if (!user) {
        throw new Error('Email non trouvé');
    }
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
        throw new Error('Mot de passe incorrect');
    }
    return user;
}

async function Login (email, motDePasse) {
    const emailNormalise = email.trim().toLowerCase();
    const compte = await authModel.findByEmail(emailNormalise);
    if (!compte) {
        throw unauthorized();
    }

    const valide = await bcrypt.compare(motDePasse, compte.password_hash);
    if (!valide) {
        throw unauthorized();
    }

    ///L'utilisateur et son rôle viennent DIRECTEMENT de la table compte
    const utilisateur = {
        id_compte: compte.id_compte,
        email: compte.EMAIL,
        role: compte.role
    };
    const token = tokenService.createAccessToken(compte);

    return {token, utilisateur};
}

function unauthorized() {
    const error = new Error('Identifiants invalides');
    error.status = 401;
    return error;
}

module.exports = {
    createAccount,
    attribuerRoleParFiche,
    updatePassword,
    findByEmail,
    findByEmailById,
    verifyPassword,
    createAccountAdherent,
    createAccountCoach,
    lierCompteFiche,
    findComptesNonLies,
    Login
};
