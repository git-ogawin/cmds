import { useState, useEffect, useCallback } from 'react';
import { transfertsApi } from '@/api/transferts';
import { useAuth } from '@/auth/useAuth';

export function useTransferts() {
  const { token } = useAuth();
  const [transferts, setTransferts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [magasinId, setMagasinId] = useState('');
  const [direction, setDirection] = useState(''); // '' | 'entrant' | 'sortant'

  const fetchTransferts = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await transfertsApi.getAll(token, startDate, endDate, magasinId, direction);
      setTransferts(data);
    } catch (err) {
      setError(err.message || "Erreur lors du chargement de l'historique.");
    } finally {
      setLoading(false);
    }
  }, [token, startDate, endDate, magasinId, direction]);

  useEffect(() => {
    fetchTransferts();
  }, [fetchTransferts]);

  const createTransfert = useCallback(async (data) => {
    setIsProcessing(true);
    try {
      const response = await transfertsApi.create(data, token);
      await fetchTransferts();
      return response;
    } finally {
      setIsProcessing(false);
    }
  }, [token, fetchTransferts]);

  const confirmerTransfert = useCallback(async (id) => {
    setIsProcessing(true);
    try {
      const response = await transfertsApi.confirmer(id, token);
      await fetchTransferts();
      return response;
    } finally {
      setIsProcessing(false);
    }
  }, [token, fetchTransferts]);

  const annulerTransfert = useCallback(async (id) => {
    setIsProcessing(true);
    try {
      const response = await transfertsApi.annuler(id, token);
      await fetchTransferts();
      return response;
    } finally {
      setIsProcessing(false);
    }
  }, [token, fetchTransferts]);

  return {
    transferts, loading, error, isProcessing,
    createTransfert, confirmerTransfert, annulerTransfert,
    refetch: fetchTransferts,
    startDate, setStartDate, endDate, setEndDate, magasinId, setMagasinId,
    direction, setDirection,
  };
}
