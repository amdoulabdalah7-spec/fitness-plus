import http, { unwrap } from './http'

export const abonnementsApi = {
  list: () => unwrap(http.get('/abonnements')), // public
  create: (data) => unwrap(http.post('/abonnements', data)), // admin
}
