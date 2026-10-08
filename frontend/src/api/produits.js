import { apiFetch } from './client';

export const produitsApi = {
  getAll: (token, magasinId = null) => {
    const url = magasinId ? `/api/produits?magasinId=${magasinId}` : '/api/produits';
    return apiFetch(url, { token });
  },
  create: (data, token) => apiFetch('/api/produits', { method: 'POST', body: data, token }),
  update: (id, data, token) => apiFetch(`/api/produits/${id}`, { method: 'PUT', body: data, token }),
  updatePrixGros: (id, prixVenteGros, token) => apiFetch(`/api/produits/${id}/prix-gros`, { method: 'PATCH', body: { prixVenteGros }, token }),
  archive: (id, token) => apiFetch(`/api/produits/${id}`, { method: 'DELETE', token }),
};