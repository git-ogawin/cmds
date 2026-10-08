import { apiFetch } from './client';

export const stockApi = {
  getByMagasin: (magasinId, token) => apiFetch(`/api/stock/magasin/${magasinId}`, { token }),
  updatePrix: (id, data, token) => apiFetch(`/api/stock/${id}/prix`, { method: 'PUT', body: data, token }),
  declarerPerte: (data, token) => apiFetch('/api/pertes', { method: 'POST', body: data, token }),
  
  // NOUVELLE FONCTION D'EXPORT
  exportCatalogue: async (magasinId, token) => {
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
    const url = `${baseUrl}/api/stock/export/${magasinId}`;
    
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      throw new Error("Impossible de générer le catalogue.");
    }

    return res.blob(); // On récupère le fichier en format binaire (blob)
  }
};