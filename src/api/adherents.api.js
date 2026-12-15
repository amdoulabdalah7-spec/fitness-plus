import http, { unwrap } from './http'

export const adherentsApi = {
  list: () => unwrap(http.get('/adherents')), // coach, admin
  get: (id) => unwrap(http.get(`/adherents/${id}`)), // soi-même, coach, admin
  create: (data) => unwrap(http.post('/adherents', data)), // admin
  update: (id, data) => unwrap(http.put(`/adherents/${id}`, data)), // soi-même, coach, admin
  remove: (id) => unwrap(http.delete(`/adherents/${id}`)), // admin
  /** Toutes les séances auxquelles l'adhérent est inscrit (+ present) — soi-même, coach, admin */
  participations: (id) => unwrap(http.get(`/adherents/${id}/participations`)),
}
