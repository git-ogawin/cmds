import { apiFetch } from './client';

export const vitrineApi = {
  magasins: () => apiFetch('/api/public/magasins'),
  produits: (categorie) => apiFetch(`/api/public/produits${categorie ? `?categorie=${encodeURIComponent(categorie)}` : ''}`),
  categories: () => apiFetch('/api/public/categories'),
  contact: (data) => apiFetch('/api/public/contact', { method: 'POST', body: data }),
};