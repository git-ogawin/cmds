import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/auth/useAuth';
import { dashboardApi } from '@/api/dashboard';

const premierJourDuMois = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10); };
const aujourdHui = () => new Date().toISOString().slice(0, 10);

export function useDashboard() {
  const { token } = useAuth();
  const [startDate, setStartDate] = useState(premierJourDuMois());
  const [endDate, setEndDate] = useState(aujourdHui());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const charger = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await dashboardApi.get(token, { startDate, endDate }));
    } catch (err) {
      setError(err.message || 'Erreur lors du chargement du tableau de bord.');
    } finally {
      setLoading(false);
    }
  }, [token, startDate, endDate]);

  useEffect(() => { charger(); }, [charger]);

  return { data, loading, error, startDate, setStartDate, endDate, setEndDate };
}