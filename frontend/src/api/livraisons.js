import { apiFetch } from './client';

export const livraisonsApi = {
  getAll: (token) => apiFetch('/api/livraisons', { token }),
  create: (data, token) => apiFetch('/api/livraisons', { method: 'POST', body: data, token }),
  updateStatut: (id, statut, token) => apiFetch(`/api/livraisons/${id}/statut`, { method: 'PATCH', body: { statut }, token }),
};