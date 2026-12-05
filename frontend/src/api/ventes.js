import { apiFetch } from './client';

export const ventesApi = {
  list: (
    token,
    {
      statut,
      type,
      magasinId,
      startDate,
      endDate,
      montantMin,
      montantMax,
      sortBy = 'date',
      sortOrder = 'desc',
      page = 1,
      limit = 15,
    } = {}
  ) => {
    const params = new URLSearchParams();

    if (statut) params.append('statut', statut);
    if (type) params.append('type', type);
    if (magasinId) params.append('magasinId', magasinId);
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    if (
      montantMin !== undefined &&
      montantMin !== null &&
      montantMin !== ''
    ) {
      params.append('montantMin', montantMin);
    }

    if (
      montantMax !== undefined &&
      montantMax !== null &&
      montantMax !== ''
    ) {
      params.append('montantMax', montantMax);
    }

    params.append('sortBy', sortBy);
    params.append('sortOrder', sortOrder);
    params.append('page', page);
    params.append('limit', limit);

    const query = params.toString();

    return apiFetch(
      `/api/ventes${query ? `?${query}` : ''}`,
      { token }
    );
  },

  create: (data, token) =>
    apiFetch('/api/ventes', {
      method: 'POST',
      body: data,
      token,
    }),

  update: (id, data, token) =>
    apiFetch(`/api/ventes/${id}`, {
      method: 'PATCH',
      body: data,
      token,
    }),

  getByNumero: (numero, token) =>
    apiFetch(`/api/ventes/numero/${numero}`, {
      token,
    }),

  livrer: (id, token) =>
    apiFetch(`/api/ventes/${id}/livrer`, {
      method: 'PATCH',
      token,
    }),

  annuler: (id, token) =>
    apiFetch(`/api/ventes/${id}/annuler`, {
      method: 'PATCH',
      token,
    }),

  encaisser: (id, token) =>
    apiFetch(`/api/ventes/${id}/encaisser`, {
      method: 'PATCH',
      token,
    }),
};