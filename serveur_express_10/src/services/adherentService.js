const adherentModel = require('../models/adherentModel');
const participationModel = require('../models/participationModel');


async function createAdherent(data){
    const {nom, prenom, date_naissance, adresse, telephone, sexe, contrat} = data;

    ///Création du nouvel adherent (+ sa ligne d'identité dans la table utilisateur)
    const adherent = await adherentModel.createAdherent(data);
    return {success: true, data: adherent};

}

async function updateAdherent(id, data){
    ///Vérifier l'identifiant
    if (id <= 0){
        return {success: false, error: 'IDENTIFIANT_NON_VALIDE'};
    }

    const {nom, prenom, date_naissance, adresse, telephone, sexe, contrat} = data;

    //Mettre à jour l'adherent (identité + fiche)
    const affectedRows = await adherentModel.update(id, data);
    if (affectedRows > 0) return {success: true};

    //Vérifier si l'adherent existe dans la base de données 
    const adherent = await adherentModel.findById(id);
    if (adherent) return {success : true};

    return {success: false, error: 'INTROUVABLE'};
}

async function deleteAdherent(id){
    //Vérifier si l'adherent existe
    const adherent = await adherentModel.findById(id);
    if(!adherent) return ({success: false, error: 'INTROUVABLE'});

    //Supprimer les participations de l'adherent
    await participationModel.deleteSeanceAdherent(id);

    //supprimer l'adherent
    const affectedRows = await adherentModel.remove(id);
    if(affectedRows>0) return {success: true};

    return {success: false, error: 'SUPPRESSION_NON_REUSSIE'};
}


module.exports = {
    createAdherent,
    updateAdherent,
    deleteAdherent
}

