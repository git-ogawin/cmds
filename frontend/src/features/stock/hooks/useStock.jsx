import { useState, useEffect, useCallback } from 'react';
import { stockApi } from '@/api/stock';
import { useAuth } from '@/auth/useAuth';

export function useStock(magasinId) {
  const { token } = useAuth();

  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchStock = useCallback(async () => {
    if (!token || !magasinId) {
      setStocks([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await stockApi.getByMagasin(
        magasinId,
        token
      );

      setStocks(
        Array.isArray(data)
          ? data
          : []
      );
    } catch (err) {
      console.error(
        'Erreur chargement stock :',
        err
      );

      setStocks([]);
      setError(
        err?.message ||
          'Erreur lors du chargement du stock.'
      );
    } finally {
      setLoading(false);
    }
  }, [token, magasinId]);

  useEffect(() => {
    fetchStock();
  }, [fetchStock]);

  return {
    stocks,
    loading,
    error,
    refetch: fetchStock,
  };
}