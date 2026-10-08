import { apiFetch } from './client';

export const dashboardApi = {
  get: (token, { startDate, endDate } = {}) => {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    const qs = params.toString();
    return apiFetch(`/api/dashboard${qs ? `?${qs}` : ''}`, { token });
  },
  ventes: (token, { startDate, endDate, magasinId } = {}) => {
    const params = new URLSearchParams({ startDate, endDate });
    if (magasinId) params.append('magasinId', magasinId);
    return apiFetch(`/api/dashboard/ventes?${params}`, { token });
  },
  // NOUVELLE ROUTE PERTES
  pertes: (token, { startDate, endDate, magasinId } = {}) => {
    const params = new URLSearchParams({ startDate, endDate });
    if (magasinId) params.append('magasinId', magasinId);
    return apiFetch(`/api/dashboard/pertes?${params}`, { token });
  },
};