import { apiFetch } from './client';

export const achatsApi = {
  create: (
    data,
    token
  ) =>
    apiFetch(
      '/api/achats',
      {
        method: 'POST',
        body: data,
        token,
      }
    ),

  list: (
    token,
    params = null
  ) => {
    const query =
      params instanceof URLSearchParams
        ? `?${params.toString()}`
        : '';

    return apiFetch(
      `/api/achats${query}`,
      {
        token,
      }
    );
  },

  show: (
    id,
    token
  ) =>
    apiFetch(
      `/api/achats/${id}`,
      {
        token,
      }
    ),
};