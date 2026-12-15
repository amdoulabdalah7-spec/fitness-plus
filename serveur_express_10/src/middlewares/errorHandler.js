const errorHandler = (err, req, res, next) => {
        if (res.headersSent){
            return next(err);
        }

        if (err.type === 'entity.parse.failed') {
            return res.status(400).json({
                message: 'Corps JSON invalide. Envoyez un JSON valide.'
            });
        }

        if (err.status === 401) {
            return res.status(401).json({
                message: err.message
            });
        }

        if (err.status === 403) {
            return res.status(403).json({
                message: err.message
            });
        }

        console.log(err);
        return res.status(500).json({
            message: 'Erreur interne du serveur'
        })
}

module.exports = errorHandler;