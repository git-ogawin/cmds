import { apiFetch } from './client';

export const transfertsApi = {
  getAll: (
    token,
    {
      startDate,
      endDate,
      magasinId,
      direction,
      page = 1,
      limite = 12,
      attente = false,
    } = {}
  ) => {
    const params = new URLSearchParams();

    if (startDate) {
      params.set('startDate', startDate);
    }

    if (endDate) {
      params.set('endDate', endDate);
    }

    if (magasinId) {
      params.set('magasinId', magasinId);
    }

    if (direction) {
      params.set('direction', direction);
    }

    if (attente) {
      params.set('attente', '1');
    } else {
      params.set('page', String(page));
      params.set('limite', String(limite));
    }

    return apiFetch(
      `/api/transferts?${params.toString()}`,
      { token }
    );
  },

  create: (data, token) =>
    apiFetch('/api/transferts', {
      method: 'POST',
      body: data,
      token,
    }),

  confirmer: (id, token) =>
    apiFetch(`/api/transferts/${id}/confirmer`, {
      method: 'PATCH',
      token,
    }),

  annuler: (id, token) =>
    apiFetch(`/api/transferts/${id}/annuler`, {
      method: 'PATCH',
      token,
    }),
};