import { apiFetch } from './client';

export const achatsApi = {
  create: (data, token) => apiFetch('/api/achats', { method: 'POST', body: data, token }),
};