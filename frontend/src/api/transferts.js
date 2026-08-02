import { apiFetch } from './client';

export const transfertsApi = {
  getAll: (token, startDate = null, endDate = null, magasinId = null, direction = null) => {
    let url = '/api/transferts';
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    if (magasinId) params.append('magasinId', magasinId);
    if (direction) params.append('direction', direction);
    if (params.toString()) {
      url += '?' + params.toString();
    }
    return apiFetch(url, { token });
  },
  create: (data, token) => apiFetch('/api/transferts', { method: 'POST', body: data, token }),
  confirmer: (id, token) => apiFetch(`/api/transferts/${id}/confirmer`, { method: 'PATCH', token }),
  annuler: (id, token) => apiFetch(`/api/transferts/${id}/annuler`, { method: 'PATCH', token }),
};
