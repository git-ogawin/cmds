import { apiFetch } from './client';

export const utilisateursApi = {
  list: (token, { role } = {}) => {
    const qs = role ? `?role=${role}` : '';
    return apiFetch(`/api/users${qs}`, { token });
  },

  create: (data, token) =>
    apiFetch('/api/users', { method: 'POST', body: data, token }),

  update: (id, data, token) =>
    apiFetch(`/api/users/${id}`, { method: 'PATCH', body: data, token }),

  toggleActif: (id, actif, token) =>
    apiFetch(`/api/users/${id}/actif`, {
      method: 'PATCH',
      body: { actif },
      token,
    }),

  historique: (id, token) =>
    apiFetch(`/api/users/${id}/historique`, { token }),
  annuaire: (token) =>
  apiFetch('/api/users/annuaire', { token }),
};