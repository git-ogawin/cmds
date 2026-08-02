import { useState, useEffect, useCallback } from 'react';
import { magasinsApi } from '@/api/magasins';
import { useAuth } from '@/auth/useAuth';

export function useMagasins() {
  const { token } = useAuth();
  const [magasins, setMagasins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchMagasins = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await magasinsApi.getAll(token);
      setMagasins(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchMagasins();
  }, [fetchMagasins]);

  const createMagasin = async (data) => {
    const newMagasin = await magasinsApi.create(data, token);
    setMagasins(prev => [...prev, newMagasin]);
    return newMagasin;
  };

  const updateMagasin = async (id, data) => {
    const updated = await magasinsApi.update(id, data, token);
    setMagasins(prev => prev.map(m => m.id === id ? updated : m));
    return updated;
  };

  const archiveMagasin = async (id) => {
    await magasinsApi.archive(id, token);
    // On retire de la liste car l'API ne renvoie que les actifs
    setMagasins(prev => prev.filter(m => m.id !== id));
  };

  return { magasins, loading, error, createMagasin, updateMagasin, archiveMagasin, refetch: fetchMagasins };
}