import http, { unwrap } from './http'

export const seancesApi = {
  list: () => unwrap(http.get('/seances')), // public
  create: (data) => unwrap(http.post('/seances', data)), // coach, admin (droit seance.creer)
  /** Inscrits d'une séance : [{ id_adherent, nom, prenom, telephone, present }] — coach, admin */
  participants: (id) => unwrap(http.get(`/seances/${id}/participants`)),
}
