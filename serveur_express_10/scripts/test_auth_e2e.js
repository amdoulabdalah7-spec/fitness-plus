/// Test de bout en bout des 3 types de routes :
///   - publique
///   - protégée (JWT + vérification d'identité)
///   - protégée par rôle / par droit
/// Usage : node scripts/test_auth_e2e.js   (serveur lancé au préalable sur :3000)
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

const BASE = 'http://localhost:3000';
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME
});

let passes = 0, echecs = 0;
function verifier(nom, obtenu, attendu) {
  const ok = JSON.stringify(obtenu) === JSON.stringify(attendu);
  if (ok) { passes++; console.log(`  ✔ ${nom} (${obtenu})`); }
  else { echecs++; console.log(`  ✘ ${nom} — obtenu ${JSON.stringify(obtenu)}, attendu ${JSON.stringify(attendu)}`); }
}

async function api(method, url, { token, body } = {}) {
  const res = await fetch(BASE + url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  let data = null;
  try { data = await res.json(); } catch { /* pas de corps JSON */ }
  return { status: res.status, data };
}

(async () => {
  /// ----------------------------------------------------------
  /// MISE EN PLACE : 3 comptes de test (adherent, coach, admin)
  /// ----------------------------------------------------------
  console.log('\n=== MISE EN PLACE DES DONNÉES DE TEST ===');
  const hash = await bcrypt.hash('Test1234!', 10);

  await pool.query('DELETE FROM participation WHERE id_adherent IN (SELECT id_adherent FROM adherent WHERE id_utilisateur IN (SELECT id_utilisateur FROM utilisateur WHERE nom = "ZZTest"))');
  await pool.query('DELETE FROM adherent WHERE id_utilisateur IN (SELECT id_utilisateur FROM utilisateur WHERE nom = "ZZTest")');
  await pool.query('DELETE FROM coach WHERE id_utilisateur IN (SELECT id_utilisateur FROM utilisateur WHERE nom = "ZZTest")');
  await pool.query('DELETE FROM utilisateur WHERE nom = "ZZTest"');
  await pool.query('DELETE FROM compte WHERE EMAIL LIKE "%zztest%"');

  /// L'identité vit dans la table utilisateur ; la fiche adherent/coach la référence
  const [rUA] = await pool.query('INSERT INTO utilisateur (nom, prenom, date_naissance, adresse, telephone, sexe) VALUES ("ZZTest", "Adherent", "1995-01-01", "1 rue de test", "0600000001", 1)');
  const idUtilAdherent = rUA.insertId;
  const [rA] = await pool.query('INSERT INTO adherent (id_utilisateur, contrat) VALUES (?, 1)', [idUtilAdherent]);
  const idAdherent = rA.insertId;
  const [rUC] = await pool.query('INSERT INTO utilisateur (nom, prenom, telephone) VALUES ("ZZTest", "Coach", "0600000002")');
  const idUtilCoach = rUC.insertId;
  const [rC] = await pool.query('INSERT INTO coach (id_utilisateur, specialite) VALUES (?, "Test")', [idUtilCoach]);
  const idCoach = rC.insertId;

  const [rCompteA] = await pool.query('INSERT INTO compte (EMAIL, password_hash, id_role) VALUES ("adherent.zztest@test.fr", ?, (SELECT id_role FROM role WHERE nom = "adherent"))', [hash]);
  const [rCompteC] = await pool.query('INSERT INTO compte (EMAIL, password_hash, id_role) VALUES ("coach.zztest@test.fr", ?, (SELECT id_role FROM role WHERE nom = "coach"))', [hash]);
  const [rCompteAdm] = await pool.query('INSERT INTO compte (EMAIL, password_hash, id_role) VALUES ("admin.zztest@test.fr", ?, (SELECT id_role FROM role WHERE nom = "admin"))', [hash]);
  /// Le lien de connexion vit dans utilisateur.id_compte
  await pool.query('UPDATE utilisateur SET id_compte = ? WHERE id_utilisateur = ?', [rCompteA.insertId, idUtilAdherent]);
  await pool.query('UPDATE utilisateur SET id_compte = ? WHERE id_utilisateur = ?', [rCompteC.insertId, idUtilCoach]);
  console.log(`adherent id=${idAdherent} / coach id=${idCoach} créés`);

  /// ----------------------------------------------------------
  /// 1. ROUTES PUBLIQUES (sans token)
  /// ----------------------------------------------------------
  console.log('\n=== 1. ROUTES PUBLIQUES ===');
  verifier('GET / (Hello World)', (await api('GET', '/')).status, 200);
  verifier('GET /seances sans token', (await api('GET', '/seances')).status, 200);
  verifier('GET /abonnements sans token', (await api('GET', '/abonnements')).status, 200);
  verifier('GET /coachs sans token', (await api('GET', '/coachs')).status, 200);
  const loginPublique = await api('POST', '/auth/login', { body: { email: 'adherent.zztest@test.fr', password: 'Test1234!' } });
  verifier('POST /auth/login adherent', loginPublique.status, 200);
  const tokenAdherent = loginPublique.data?.token;
  verifier('login renvoie le rôle adherent', loginPublique.data?.utilisateur?.role, 'adherent');
  const loginCoach = await api('POST', '/auth/login', { body: { email: 'coach.zztest@test.fr', password: 'Test1234!' } });
  verifier('POST /auth/login coach', loginCoach.status, 200);
  const tokenCoach = loginCoach.data?.token;
  verifier('login renvoie le rôle coach', loginCoach.data?.utilisateur?.role, 'coach');
  const loginAdmin = await api('POST', '/auth/login', { body: { email: 'admin.zztest@test.fr', password: 'Test1234!' } });
  verifier('POST /auth/login admin', loginAdmin.status, 200);
  const tokenAdmin = loginAdmin.data?.token;
  const loginMauvais = await api('POST', '/auth/login', { body: { email: 'adherent.zztest@test.fr', password: 'mauvais' } });
  verifier('POST /auth/login mauvais mdp → 401', loginMauvais.status, 401);
  const register = await api('POST', '/auth/register', { body: { email: 'nouveau.zztest@test.fr', password_hash: 'Test1234!' } });
  verifier('POST /auth/register (rôle adherent par défaut)', register.status, 201);

  /// ----------------------------------------------------------
  /// 2. ROUTES PROTÉGÉES SANS TOKEN → 401
  /// ----------------------------------------------------------
  console.log('\n=== 2. SANS TOKEN → 401 ===');
  verifier('GET /adherents sans token', (await api('GET', '/adherents')).status, 401);
  verifier('GET /auth/me sans token', (await api('GET', '/auth/me')).status, 401);
  verifier('POST /seances sans token', (await api('POST', '/seances', { body: {} })).status, 401);
  verifier('PUT /participations/1/1 sans token', (await api('PUT', '/participations/1/1')).status, 401);
  verifier('token bidon → 401', (await api('GET', '/adherents', { token: 'bidon' })).status, 401);

  /// ----------------------------------------------------------
  /// 3. ROUTES PROTÉGÉES PAR RÔLE → 403 si rôle insuffisant
  /// ----------------------------------------------------------
  console.log('\n=== 3. ROUTES PROTÉGÉES PAR RÔLE ===');
  verifier('adherent → GET /adherents = 403', (await api('GET', '/adherents', { token: tokenAdherent })).status, 403);
  verifier('adherent → DELETE /adherents/:id = 403', (await api('DELETE', `/adherents/${idAdherent}`, { token: tokenAdherent })).status, 403);
  verifier('adherent → POST /seances = 403', (await api('POST', '/seances', { token: tokenAdherent, body: {} })).status, 403);
  verifier('adherent → POST /abonnements = 403', (await api('POST', '/abonnements', { token: tokenAdherent, body: {} })).status, 403);
  verifier('adherent → POST /coachs = 403', (await api('POST', '/coachs', { token: tokenAdherent, body: {} })).status, 403);
  verifier('adherent → POST /auth/register/coach/:id = 403', (await api('POST', `/auth/register/coach/${idCoach}`, { token: tokenAdherent, body: { email: 'x.zztest@test.fr', password_hash: 'Test1234!' } })).status, 403);
  verifier('coach → GET /adherents = 200', (await api('GET', '/adherents', { token: tokenCoach })).status, 200);
  verifier('coach → DELETE /adherents/:id = 403 (admin only)', (await api('DELETE', `/adherents/${idAdherent}`, { token: tokenCoach })).status, 403);
  verifier('coach → POST /coachs = 403', (await api('POST', '/coachs', { token: tokenCoach, body: {} })).status, 403);
  verifier('admin → GET /adherents = 200', (await api('GET', '/adherents', { token: tokenAdmin })).status, 200);

  /// ----------------------------------------------------------
  /// 4. ROUTES PROTÉGÉES PAR DROIT (table role_droit)
  /// ----------------------------------------------------------
  console.log('\n=== 4. DROITS (table role_droit) ===');
  const meAdherent = await api('GET', '/auth/me', { token: tokenAdherent });
  verifier('GET /auth/me adherent', meAdherent.status, 200);
  verifier('me: rôle adherent', meAdherent.data?.role, 'adherent');
  verifier('me: droits adherent', meAdherent.data?.droits, ['inscription.gerer']);
  const meCoach = await api('GET', '/auth/me', { token: tokenCoach });
  verifier('me: droits coach contient seance.creer', meCoach.data?.droits?.includes('seance.creer'), true);
  verifier('me: droits coach ne contient pas adherent.supprimer', meCoach.data?.droits?.includes('adherent.supprimer'), false);

  /// ----------------------------------------------------------
  /// 5. VÉRIFICATION D'IDENTITÉ (chacun gère ses infos perso)
  /// ----------------------------------------------------------
  console.log('\n=== 5. VÉRIFICATION D\'IDENTITÉ ===');
  verifier('adherent → GET /adherents/:sonId = 200', (await api('GET', `/adherents/${idAdherent}`, { token: tokenAdherent })).status, 200);
  verifier('adherent → GET /adherents/:autreId = 403', (await api('GET', '/adherents/999999', { token: tokenAdherent })).status, 403);
  const majAdherent = await api('PUT', `/adherents/${idAdherent}`, { token: tokenAdherent, body: { nom: 'ZZTest', prenom: 'Adherent', date_naissance: '1995-01-01', adresse: '2 rue de test (modifiée)', contrat: 1 } });
  verifier('adherent → PUT /adherents/:sonId (info perso) = 200', majAdherent.status, 200);
  verifier('adherent → PUT /adherents/:autreId = 403', (await api('PUT', '/adherents/999999', { token: tokenAdherent, body: { nom: 'X', prenom: 'X', date_naissance: '1995-01-01', adresse: 'X', contrat: 1 } })).status, 403);
  verifier('coach → GET /adherents/:autreId = 200 (staff)', (await api('GET', `/adherents/${idAdherent}`, { token: tokenCoach })).status, 200);
  verifier('adherent → GET /participations/:autreId/1 = 403', (await api('GET', `/participations/999999/1`, { token: tokenAdherent })).status, 403);

  /// ----------------------------------------------------------
  /// 6. CAS MÉTIER : séance par un coach (rôle + droit)
  /// ----------------------------------------------------------
  console.log('\n=== 6. CRÉATION DE SÉANCE PAR UN COACH ===');
  const nouvelleSeance = await api('POST', '/seances', { token: tokenCoach, body: {
    date_seance: '2027-01-15', heure_debut: '08:00:00', heure_fin: '09:00:00',
    nb_max_participant: 10, id_coach: idCoach, id_salle: 1
  } });
  verifier('coach → POST /seances valide = 201', nouvelleSeance.status, 201);
  const seanceInvalide = await api('POST', '/seances', { token: tokenCoach, body: {
    date_seance: '2027-01-15', heure_debut: '08:00:00', heure_fin: '09:00:00',
    nb_max_participant: 2, id_coach: idCoach, id_salle: 1
  } });
  verifier('coach → POST /seances capacité < 5 = 400', seanceInvalide.status, 400);

  /// ----------------------------------------------------------
  /// 7. INSCRIPTION À UNE SÉANCE (id_forcé côté serveur)
  /// ----------------------------------------------------------
  console.log('\n=== 7. INSCRIPTION À UNE SÉANCE ===');
  const idSeanceTest = nouvelleSeance.data?.id;
  verifier('séance de test créée', Boolean(idSeanceTest), true);
  if (idSeanceTest) {
    const inscription = await api('POST', '/participations', { token: tokenAdherent, body: { id_seance: idSeanceTest, id_adherent: 999999 } });
    verifier('adherent → POST /participations = 201 (id_forcé côté serveur)', inscription.status, 201);
    verifier('id_forcé = son propre id, pas celui envoyé (999999)', Number(inscription.data?.id_adherent), idAdherent);
    verifier('adherent → GET /participations/:sonId/:seance = 200', (await api('GET', `/participations/${idAdherent}/${idSeanceTest}`, { token: tokenAdherent })).status, 200);
    verifier('coach → GET /participations/:autreId/:seance = 200 (staff)', (await api('GET', `/participations/${idAdherent}/${idSeanceTest}`, { token: tokenCoach })).status, 200);
    verifier('adherent → DELETE /participations/:sonId/:seance = 200', (await api('DELETE', `/participations/${idAdherent}/${idSeanceTest}`, { token: tokenAdherent })).status, 200);
    verifier('adherent → PUT présence = 403 (réservé coach/admin)', (await api('PUT', `/participations/${idAdherent}/${idSeanceTest}`, { token: tokenAdherent })).status, 403);
  }

  /// ----------------------------------------------------------
  /// NETTOYAGE
  /// ----------------------------------------------------------
  console.log('\n=== NETTOYAGE ===');
  await pool.query('DELETE FROM participation WHERE id_adherent = ?', [idAdherent]);
  if (nouvelleSeance.data?.id) await pool.query('DELETE FROM seance WHERE id_seance = ?', [nouvelleSeance.data.id]);
  await pool.query('DELETE FROM adherent WHERE id_adherent = ?', [idAdherent]);
  await pool.query('DELETE FROM utilisateur WHERE id_utilisateur = ?', [idUtilAdherent]);
  await pool.query('DELETE FROM coach WHERE id_coach = ?', [idCoach]);
  await pool.query('DELETE FROM utilisateur WHERE id_utilisateur = ?', [idUtilCoach]);
  await pool.query('DELETE FROM compte WHERE EMAIL LIKE "%zztest%"');
  await pool.end();

  console.log(`\n=== RÉSULTAT : ${passes} réussis / ${echecs} échecs ===`);
  process.exit(echecs > 0 ? 1 : 0);
})().catch(err => { console.error('ERREUR TEST :', err); process.exit(1); });
