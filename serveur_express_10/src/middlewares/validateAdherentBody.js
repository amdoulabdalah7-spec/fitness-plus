const validateAdherentBody = (req, res, next) => {
    const {
        nom,
        prenom,
        date_naissance,
        adresse,
        contrat
    } = req.body;

    const champsManquants = [];
    if(!nom?.trim()) champsManquants.push('nom');
    if(!prenom?.trim()) champsManquants.push('prenom');
    if(!date_naissance?.trim()) champsManquants.push('date_naissance');
    if(!adresse?.trim()) champsManquants.push('adresse');
    if(!contrat) champsManquants.push('contrat');

    if (champsManquants.length > 0){

        return res.status(400).json({
            message: 'champs obligatoires manquants',
            champs: champsManquants
        })
    }

    next();
}

module.exports = validateAdherentBody;