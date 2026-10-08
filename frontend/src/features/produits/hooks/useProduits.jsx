import { useState, useEffect, useCallback } from 'react';
import { produitsApi } from '@/api/produits';
import { useAuth } from '@/auth/useAuth';

export function useProduits(magasinId = null) {
  const { token } = useAuth();
  const [produits, setProduits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProduits = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      // On passe le magasinId à l'API
      const data = await produitsApi.getAll(token, magasinId);
      setProduits(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, magasinId]); 

  useEffect(() => {
    fetchProduits();
  }, [fetchProduits]);

  const createProduit = async (data) => {
    const newProduit = await produitsApi.create(data, token);
    setProduits(prev => [...prev, newProduit]);
    return newProduit;
  };

  const updateProduit = async (id, data) => {
    const updated = await produitsApi.update(id, data, token);
    setProduits(prev => prev.map(p => p.id === id ? updated : p));
    return updated;
  };
  const updatePrixGrosProduit = useCallback(async (id, prixVenteGros) => {
  const updated = await produitsApi.updatePrixGros(id, prixVenteGros, token);
  setProduits((prev) => prev.map((p) => (p.id === id ? updated : p)));
  return updated;
}, [token]);
// ... et l'exposer dans le retour du hook

  const archiveProduit = async (id) => {
    await produitsApi.archive(id, token);
    setProduits(prev => prev.filter(p => p.id !== id));
  };

  return { produits, loading, error, createProduit, updateProduit, updatePrixGrosProduit, archiveProduit, refetch: fetchProduits };
}