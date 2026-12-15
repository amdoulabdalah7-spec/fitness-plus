const validateRegister = (req, res, next) => {
    const {
        email,
        password_hash
    } = req.body;


    const champsManquants = [];
    if(!email?.trim()) champsManquants.push('email');
    if(!password_hash?.trim()) champsManquants.push('password_hash');

    if (champsManquants.length > 0){

        return res.status(400).json({
            message: 'champs obligatoires manquants',
            champs: champsManquants
        })
    }

    next();
}

module.exports = validateRegister;