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
      return;
    }
    setLoading(true);
    try {
      const data = await stockApi.getByMagasin(magasinId, token);
      setStocks(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, magasinId]);

  useEffect(() => {
    fetchStock();
  }, [fetchStock]);

  return { stocks, loading, error, refetch: fetchStock };
}