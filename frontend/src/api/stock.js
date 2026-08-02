import { apiFetch } from './client';

export const stockApi = {
  getByMagasin: (magasinId, token) => apiFetch(`/api/stock/magasin/${magasinId}`, { token }),
  updatePrix: (id, data, token) => apiFetch(`/api/stock/${id}/prix`, { method: 'PUT', body: data, token }),
};