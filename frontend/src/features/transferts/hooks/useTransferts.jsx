import {
  useCallback,
  useEffect,
  useState,
} from 'react';

import { transfertsApi } from '@/api/transferts';
import { useAuth } from '@/auth/useAuth';

const LIMITE = 12;

export function useTransferts() {
  const { token } = useAuth();

  const [transferts, setTransferts] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState(null);

  const [isProcessing, setIsProcessing] =
    useState(false);

  const [startDate, setStartDateState] =
    useState('');

  const [endDate, setEndDateState] =
    useState('');

  const [magasinId, setMagasinIdState] =
    useState('');

  const [direction, setDirectionState] =
    useState('');

  const fetchTransferts =
    useCallback(async () => {
      if (!token) {
        setTransferts([]);
        setTotal(0);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const response =
          await transfertsApi.getAll(
            token,
            {
              startDate,
              endDate,
              magasinId,
              direction,
              page,
              limite: LIMITE,
            }
          );

        /*
         * Sécurité supplémentaire :
         * le backend historique renvoie { items, total... }.
         */
        if (
          response &&
          !Array.isArray(response) &&
          Array.isArray(response.items)
        ) {
          setTransferts(response.items);
          setTotal(
            Number(response.total) || 0
          );
        } else {
          /*
           * Fallback pour ne pas casser
           * un ancien endpoint qui retournerait
           * encore directement un tableau.
           */
          setTransferts(
            Array.isArray(response)
              ? response
              : []
          );

          setTotal(
            Array.isArray(response)
              ? response.length
              : 0
          );
        }
      } catch (err) {
        setError(
          err?.message ||
            "Erreur lors du chargement de l'historique."
        );

        setTransferts([]);
        setTotal(0);
      } finally {
        setLoading(false);
      }
    }, [
      token,
      startDate,
      endDate,
      magasinId,
      direction,
      page,
    ]);

  useEffect(() => {
    fetchTransferts();
  }, [fetchTransferts]);

  const setStartDate =
    useCallback((value) => {
      setStartDateState(value);
      setPage(1);
    }, []);

  const setEndDate =
    useCallback((value) => {
      setEndDateState(value);
      setPage(1);
    }, []);

  const setMagasinId =
    useCallback((value) => {
      setMagasinIdState(value);
      setPage(1);
    }, []);

  const setDirection =
    useCallback((value) => {
      setDirectionState(value);
      setPage(1);
    }, []);

  const createTransfert =
    useCallback(async (data) => {
      if (!token) {
        throw new Error(
          'Session expirée. Veuillez vous reconnecter.'
        );
      }

      setIsProcessing(true);

      try {
        const response =
          await transfertsApi.create(
            data,
            token
          );

        await fetchTransferts();

        return response;
      } finally {
        setIsProcessing(false);
      }
    }, [
      token,
      fetchTransferts,
    ]);

  const confirmerTransfert =
    useCallback(async (id) => {
      if (!token) {
        throw new Error(
          'Session expirée. Veuillez vous reconnecter.'
        );
      }

      setIsProcessing(true);

      try {
        const response =
          await transfertsApi.confirmer(
            id,
            token
          );

        await fetchTransferts();

        return response;
      } finally {
        setIsProcessing(false);
      }
    }, [
      token,
      fetchTransferts,
    ]);

  const annulerTransfert =
    useCallback(async (id) => {
      if (!token) {
        throw new Error(
          'Session expirée. Veuillez vous reconnecter.'
        );
      }

      setIsProcessing(true);

      try {
        const response =
          await transfertsApi.annuler(
            id,
            token
          );

        await fetchTransferts();

        return response;
      } finally {
        setIsProcessing(false);
      }
    }, [
      token,
      fetchTransferts,
    ]);

  return {
    transferts,

    total,

    page,
    setPage,

    limite: LIMITE,

    loading,
    error,
    isProcessing,

    createTransfert,
    confirmerTransfert,
    annulerTransfert,

    refetch: fetchTransferts,

    startDate,
    setStartDate,

    endDate,
    setEndDate,

    magasinId,
    setMagasinId,

    direction,
    setDirection,
  };
}