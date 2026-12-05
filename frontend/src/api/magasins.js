import { apiFetch } from './client';

export const magasinsApi = {
  getAll: (token) => apiFetch('/api/magasins', { token }),
  create: (data, token) => apiFetch('/api/magasins', { method: 'POST', body: data, token }),
  update: (id, data, token) => apiFetch(`/api/magasins/${id}`, { method: 'PUT', body: data, token }),
  archive: (id, token) => apiFetch(`/api/magasins/${id}`, { method: 'DELETE', token }),
  historiqueUtilisateurs: (id, token) =>
  apiFetch(`/api/magasins/${id}/historique-utilisateurs`, { token }),

};