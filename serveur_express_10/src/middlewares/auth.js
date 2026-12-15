const jwt = require('jsonwebtoken');
const authModel = require('../models/authModel.js');
const roleModel = require('../models/roleModel.js');
const adherentModel = require('../models/adherentModel.js');

/// ============================================================
/// 1. ROUTE PROTÉGÉE : vérifie que la requête porte un JWT valide
///    (aucun rôle exigé — juste être connecté).
///    Le token ne contient que l'id_compte : le rôle est lu
///    DIRECTEMENT dans la table compte à chaque requête.
/// ============================================================
async function authenticate(req, res, next) {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
        return res.status(401).json({ message: 'Authentification requise (token manquant)' });
    }

    let payload;
    try {
        payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
        return res.status(401).json({ message: 'Token invalide ou expiré' });
    }

    try {
        /// Le rôle vient de la base (compte -> role), jamais du token
        const compte = await authModel.findById(payload.sub);
        if (!compte) {
            return res.status(401).json({ message: 'Compte introuvable' });
        }

        req.auth = {
            id_compte: compte.id_compte,
            role: compte.role
        };
        next();
    } catch (err) {
        next(err);
    }
}

/// ============================================================
/// 2. ROUTE PROTÉGÉE PAR RÔLE : exige un des rôles passés
///    Ex. requireRole('coach', 'admin')
/// ============================================================
function requireRole(...rolesAutorises) {
    return (req, res, next) => {
        if (!req.auth) {
            return res.status(401).json({ message: 'Authentification requise' });
        }
        if (!rolesAutorises.includes(req.auth.role)) {
            return res.status(403).json({
                message: `Accès refusé : rôle '${req.auth.role}' non autorisé (rôles acceptés : ${rolesAutorises.join(', ')})`
            });
        }
        next();
    };
}

/// ============================================================
/// 3. ROUTE PROTÉGÉE PAR DROIT : vérifie que le rôle du compte
///    possède le droit demandé (tables role_droit / droit)
///    Ex. requireDroit('adherent.supprimer')
/// ============================================================
function requireDroit(libelleDroit) {
    return async (req, res, next) => {
        try {
            if (!req.auth) {
                return res.status(401).json({ message: 'Authentification requise' });
            }

            /// Récupérer l'id du rôle à partir du nom porté par le token
            const role = await roleModel.findByNom(req.auth.role);
            if (!role) {
                return res.status(403).json({ message: 'Rôle inconnu' });
            }

            const autorise = await roleModel.roleAPourDroit(role.id_role, libelleDroit);
            if (!autorise) {
                return res.status(403).json({ message: `Accès refusé : droit '${libelleDroit}' manquant` });
            }

            next();
        } catch (err) {
            next(err);
        }
    };
}

/// ============================================================
/// VÉRIFICATION D'IDENTITÉ (route protégée : chacun gère ses
/// propres données). Compare l'adhérent lié au compte connecté
/// avec l'identifiant demandé dans l'URL (paramètre paramName,
/// 'id' par défaut).
///  - admin  : accès à tout
///  - coach  : accès à tout (accompagnement des adhérents)
///  - adherent : uniquement SA propre fiche
/// ============================================================
function verifierIdentiteAdherent(paramName = 'id') {
    return async (req, res, next) => {
        try {
            if (!req.auth) {
                return res.status(401).json({ message: 'Authentification requise' });
            }
            if (req.auth.role === 'admin' || req.auth.role === 'coach') {
                return next();
            }

            const idDemande = Number(req.params[paramName]);
            if (!Number.isSafeInteger(idDemande) || idDemande <= 0) {
                return res.status(400).json({ message: 'identifiant invalide' });
            }

            /// Récupérer l'adhérent lié au compte connecté
            const adherent = await adherentModel.findByIdCompte(req.auth.id_compte);
            if (!adherent || adherent.id_adherent !== idDemande) {
                return res.status(403).json({ message: 'Accès refusé : vous ne pouvez agir que sur vos propres informations' });
            }

            next();
        } catch (err) {
            next(err);
        }
    };
}

/// ============================================================
/// FORCER L'IDENTITÉ DANS LE CORPS DE LA REQUÊTE
/// Un adhérent connecté ne peut s'inscrire qu'en son nom :
/// son id_adherent est écrasé dans req.body.
/// Coach et admin peuvent inscrire n'importe quel adhérent.
/// ============================================================
async function forcerIdentiteAdherent(req, res, next) {
    try {
        if (!req.auth) {
            return res.status(401).json({ message: 'Authentification requise' });
        }
        if (req.auth.role === 'admin' || req.auth.role === 'coach') {
            return next();
        }

        const adherent = await adherentModel.findByIdCompte(req.auth.id_compte);
        if (!adherent) {
            return res.status(403).json({ message: 'Accès refusé : aucun profil adhérent lié à ce compte' });
        }

        req.body.id_adherent = adherent.id_adherent;
        next();
    } catch (err) {
        next(err);
    }
}

module.exports = {
    authenticate,
    requireRole,
    requireDroit,
    verifierIdentiteAdherent,
    forcerIdentiteAdherent
};
