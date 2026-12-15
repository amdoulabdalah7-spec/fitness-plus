import http, { unwrap } from './http'

export const authApi = {
  /** POST /auth/login -> { token, utilisateur: { id_compte, email, role } } */
  login: (email, password) =>
    unwrap(http.post('/auth/login', { email, password }, { skipAuthRedirect: true })),

  /** POST /auth/register — création libre (compte sans rôle) */
  register: (email, password) => unwrap(http.post('/auth/register', { email, password_hash: password })),

  /** GET /auth/me -> { id_compte, email, role, droits[], id_adherent, id_coach, nom, prenom } */
  me: () => unwrap(http.get('/auth/me')),

  /** POST /auth/register/adherent/:id — admin : crée l'accès d'une fiche adhérent */
  createAccesAdherent: (idAdherent, email, password) =>
    unwrap(http.post(`/auth/register/adherent/${idAdherent}`, { email, password_hash: password })),

  /** POST /auth/register/coach/:id — admin : crée l'accès d'une fiche coach */
  createAccesCoach: (idCoach, email, password) =>
    unwrap(http.post(`/auth/register/coach/${idCoach}`, { email, password_hash: password })),

  /** GET /auth/comptes/non-lies — admin : comptes reliés à aucune fiche */
  comptesNonLies: () => unwrap(http.get('/auth/comptes/non-lies')),

  /** PUT /auth/lier/adherent/:id — admin : relie un compte existant à une fiche adhérent */
  lierAdherent: (idAdherent, idCompte) => unwrap(http.put(`/auth/lier/adherent/${idAdherent}`, { id_compte: idCompte })),

  /** PUT /auth/lier/coach/:id — admin : relie un compte existant à une fiche coach */
  lierCoach: (idCoach, idCompte) => unwrap(http.put(`/auth/lier/coach/${idCoach}`, { id_compte: idCompte })),
}
