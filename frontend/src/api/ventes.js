import { apiFetch } from './client';

export const ventesApi = {
  list: (token, { statut, magasinId } = {}) => {
    const params = new URLSearchParams();
    if (statut) params.append('statut', statut);
    if (magasinId) params.append('magasinId', magasinId);
    const qs = params.toString();
    return apiFetch(`/api/ventes${qs ? `?${qs}` : ''}`, { token });
  },
  create: (data, token) => apiFetch('/api/ventes', { method: 'POST', body: data, token }),
  update: (id, data, token) => apiFetch(`/api/ventes/${id}`, { method: 'PATCH', body: data, token }),
  getByNumero: (numero, token) => apiFetch(`/api/ventes/numero/${numero}`, { token }),
  livrer: (id, token) => apiFetch(`/api/ventes/${id}/livrer`, { method: 'PATCH', token }),
  annuler: (id, token) => apiFetch(`/api/ventes/${id}/annuler`, { method: 'PATCH', token }),
};