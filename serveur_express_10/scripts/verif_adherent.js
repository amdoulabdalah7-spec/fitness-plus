/// Verifie que l'adherent du compte 1 peut consulter SA fiche.
/// Le mot de passe du compte reel m'etant inconnu, on genere le token
/// directement avec le JWT_SECRET — c'est exactement ce que produit le login.
require('dotenv').config();
const jwt = require('jsonwebtoken');
const pool = require('../src/config/db.js');
const BASE = 'http://localhost:3000';

async function api(path, token) {
    const res = await fetch(BASE + path, {
        headers: token ? { Authorization: 'Bearer ' + token } : {}
    });
    let body = '';
    try { body = JSON.stringify(await res.json()); } catch { body = ''; }
    return { status: res.status, body: body.slice(0, 250) };
}

(async () => {
    const token = jwt.sign({ sub: 1 }, process.env.JWT_SECRET, { expiresIn: '1h' });
    console.log('token genere pour le compte 1 (adherent)');

    const tests = [
        ['GET /adherents     (liste coach/admin)', '/adherents'],
        ['GET /adherents/15  (SA fiche)', '/adherents/15'],
        ['GET /adherents/1   (fiche AUTRE)', '/adherents/1'],
        ['GET /auth/me', '/auth/me'],
    ];
    for (const [label, path] of tests) {
        const r = await api(path, token);
        console.log(`${label} -> HTTP ${r.status} ${r.body}`);
    }
    /// Fermer la pool mysql avant de sortir (sinon assertion libuv au exit)
    await pool.end();
})().catch(e => { console.error('ERREUR:', e.message); process.exit(1); });
