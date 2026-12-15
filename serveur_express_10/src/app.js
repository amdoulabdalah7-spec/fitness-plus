const path = require('path');
const fs = require('fs');
require('dotenv').config({
  path: path.resolve(__dirname, '../.env')
});

const cors = require('cors');
const express = require('express');
const db = require('./config/db.js');
const requestLogger = require('./middlewares/requestLogger.js');
const notFound = require('./middlewares/notFound.js');
const errorHandler = require('./middlewares/errorHandler.js');
const adherentRoutes = require('./routes/adherent.routes.js');
const coachRoutes = require('./routes/coach.routes.js');
const abonnementRoutes = require('./routes/abonnement.routes.js');
const seanceRoutes = require('./routes/seance.routes.js');
const participationRoutes = require('./routes/participation.routes.js');
const authRoutes = require('./routes/auth.routes.js');
const app = express();

/// ============================================================
/// CONFIGURATION
///  - PORT / IP   : fournis automatiquement par alwaysdata
///                  (en local : port 3000 sur toutes les interfaces)
///  - SERVE_FRONT : 'true' en production -> Express sert aussi le
///                  front Vue compilé (dossier dist) et l'API passe
///                  sous le préfixe /api (évite le conflit entre la
///                  page /coachs du front et la route /coachs de l'API)
///  - FRONT_DIST  : chemin du dossier dist (optionnel)
/// ============================================================
const port = process.env.PORT || 3000;
const host = process.env.IP || process.env.HOST || undefined;
const SERVE_FRONT = process.env.SERVE_FRONT === 'true';
const API_PREFIX = SERVE_FRONT ? '/api' : '';
const distDir = process.env.FRONT_DIST
  ? path.resolve(process.env.FRONT_DIST)
  : path.resolve(__dirname, '../../dist');

app.use(cors());
app.use(express.json());
app.use(requestLogger);

/// ---------- API ----------
const api = express.Router();

api.get('/', (req, res) => {
  res.send('Hello World!');
});

api.use('/adherents', adherentRoutes);
api.use('/coachs', coachRoutes);
api.use('/abonnements', abonnementRoutes);
api.use('/seances', seanceRoutes);
api.use('/participations', participationRoutes);
api.use('/auth', authRoutes);

if (SERVE_FRONT) {
  app.use(API_PREFIX, api);
  app.use(API_PREFIX, notFound); // route d'API inconnue -> 404 JSON

  /// ---------- FRONT (Vue compilé) ----------
  if (fs.existsSync(path.join(distDir, 'index.html'))) {
    app.use(express.static(distDir));
    /// Toute autre page (/planning, /espace/profil, ...) renvoie index.html :
    /// c'est Vue Router qui affiche la bonne page côté navigateur.
    app.use((req, res, next) => {
      if (req.method !== 'GET' || !req.accepts('html')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    console.warn(`SERVE_FRONT=true mais aucun front compilé trouvé dans ${distDir}`);
  }
} else {
  app.use(api);
}

app.use(notFound);
app.use(errorHandler);

app.listen(port, host, () => {
  console.log(`Server is running on http://${host || 'localhost'}:${port}${API_PREFIX}`);
  if (SERVE_FRONT) console.log(`Front servi depuis ${distDir}`);
});
