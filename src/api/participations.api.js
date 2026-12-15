import http, { unwrap } from './http'

export const participationsApi = {
  /** GET /participations/:id_adherent/:id_seance — renvoie null si l'adhérent n'est pas inscrit (404) */
  async find(idAdherent, idSeance) {
    try {
      return await unwrap(http.get(`/participations/${idAdherent}/${idSeance}`))
    } catch (err) {
      if (err.status === 404) return null
      throw err
    }
  },

  /** POST /participations — un adhérent s'inscrit lui-même (id_adherent forcé côté serveur) */
  inscrire: (idSeance, idAdherent) =>
    unwrap(http.post('/participations', { id_seance: idSeance, ...(idAdherent ? { id_adherent: idAdherent } : {}) })),

  /** DELETE /participations/:id_adherent/:id_seance */
  annuler: (idAdherent, idSeance) => unwrap(http.delete(`/participations/${idAdherent}/${idSeance}`)),

  /** PUT /participations/:id_adherent/:id_seance — coach/admin : marque présent */
  marquerPresent: (idAdherent, idSeance) => unwrap(http.put(`/participations/${idAdherent}/${idSeance}`)),
}
