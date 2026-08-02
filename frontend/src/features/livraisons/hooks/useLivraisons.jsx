import { useState, useEffect, useCallback } from 'react';
import { livraisonsApi } from '@/api/livraisons';
import { useAuth } from '@/auth/useAuth';

export function useLivraisons() {
  const { token } = useAuth();
  const [livraisons, setLivraisons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);

  const fetchLivraisons = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await livraisonsApi.getAll(token);
      setLivraisons(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchLivraisons();
  }, [fetchLivraisons]);

  const createLivraison = useCallback(async (data) => {
    setIsProcessing(true);
    try {
      await livraisonsApi.create(data, token);
      await fetchLivraisons();
    } catch (err) {
      throw err;
    } finally {
      setIsProcessing(false);
    }
  }, [token, fetchLivraisons]);

  const updateStatut = useCallback(async (id, statut) => {
    try {
      await livraisonsApi.updateStatut(id, statut, token);
      await fetchLivraisons();
    } catch (err) {
      throw err;
    }
  }, [token, fetchLivraisons]);

  return { livraisons, loading, isProcessing, createLivraison, updateStatut, refetch: fetchLivraisons };
}