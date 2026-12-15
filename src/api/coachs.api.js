import http, { unwrap } from './http'

export const coachsApi = {
  list: () => unwrap(http.get('/coachs')), // public
  get: (id) => unwrap(http.get(`/coachs/${id}`)), // public
  create: (data) => unwrap(http.post('/coachs', data)), // admin
  update: (id, data) => unwrap(http.put(`/coachs/${id}`, data)), // admin
  remove: (id) => unwrap(http.delete(`/coachs/${id}`)), // admin
}
