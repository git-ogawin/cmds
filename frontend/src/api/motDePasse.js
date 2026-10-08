import { apiFetch } from './client';

export const motDePasseApi = {
  demanderReinitialisation: (email) => apiFetch('/api/mot-de-passe/oublie', { method: 'POST', body: { email } }),
  reinitialiser: (token, motDePasse) => apiFetch('/api/mot-de-passe/reinitialiser', { method: 'POST', body: { token, motDePasse } }),
};