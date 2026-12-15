function validateLogin(req, res, next) {
  const { email, password } = req.body;

  if (typeof email !== 'string' ||  email.trim() === '') {
    return res.status(400).json({ 
        error: 'Données invalides' 
    });

  }

  if (typeof password !== 'string' || password.trim() === '') {
    return res.status(400).json({ 
        error: 'Format de mot de passe invalide' 
    
    });
  }

  next();
}

module.exports = validateLogin;