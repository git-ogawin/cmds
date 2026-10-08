import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/auth/useAuth';
import { utilisateursApi } from '@/api/utilisateurs';

export function useUtilisateurs() {
  const { token } = useAuth();
  const [utilisateurs, setUtilisateurs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const charger = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setUtilisateurs(await utilisateursApi.list(token));
    } catch (err) {
      setError(err.message || 'Erreur lors du chargement des utilisateurs.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { charger(); }, [charger]);

  return { utilisateurs, loading, error, refetch: charger };
}