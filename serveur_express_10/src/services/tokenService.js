const jwt = require('jsonwebtoken');

function createAccessToken(compte) {
    if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET manquant');
    }

    /// Le token ne contient QUE l'identifiant du compte.
    /// Le rôle n'est jamais porté par le token : il est lu
    /// dans la table compte à chaque requête (voir middlewares/auth.js)
    return jwt.sign(
        {
            sub: compte.id_compte
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || '1h'
        }
    );
}

module.exports = {createAccessToken};