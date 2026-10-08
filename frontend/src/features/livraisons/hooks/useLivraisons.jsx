import {
  useCallback,
  useEffect,
  useState,
} from 'react';

import {
  list,
  create,
  updateStatut as apiUpdateStatut,
  signalerIncident as apiSignalerIncident,
  resoudreIncident as apiResoudreIncident,
} from '@/api/livraisons';

import { useAuth } from '@/auth/useAuth';

export const LIVRAISONS_PAR_PAGE = 12;

export function useLivraisons() {
  const { token } = useAuth();

  const [livraisons, setLivraisons] =
    useState([]);

  const [total, setTotal] =
    useState(0);

  const [page, setPage] =
    useState(1);

  const [pages, setPages] =
    useState(1);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState(null);

  const [isProcessing, setIsProcessing] =
    useState(false);

  // =========================================================
  // FILTRES
  // =========================================================

  const [statut, setStatut] =
    useState('');

  const [startDate, setStartDate] =
    useState('');

  const [endDate, setEndDate] =
    useState('');

  const [sortOrder, setSortOrder] =
    useState('desc');

  // =========================================================
  // CHARGEMENT
  // =========================================================

  const charger = useCallback(
    async (overrides = {}) => {
      if (!token) {
        setLivraisons([]);
        setTotal(0);
        setPages(1);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      const currentPage =
        overrides.page ?? page;

      const currentStatut =
        overrides.statut ?? statut;

      const currentStartDate =
        overrides.startDate ?? startDate;

      const currentEndDate =
        overrides.endDate ?? endDate;

      const currentSortOrder =
        overrides.sortOrder ??
        sortOrder;

      try {
        const response =
          await list(
            token,
            {
              page: currentPage,
              limit:
                LIVRAISONS_PAR_PAGE,

              statut: currentStatut,

              startDate:
                currentStartDate,

              endDate:
                currentEndDate,

              sortOrder:
                currentSortOrder,
            }
          );

        const items =
          Array.isArray(
            response?.items
          )
            ? response.items
            : [];

        const totalResponse =
          Number(
            response?.meta?.total ?? 0
          );

        const pagesResponse =
          Math.max(
            1,
            Number(
              response?.meta?.pages ??
                1
            )
          );

        const pageResponse =
          Number(
            response?.meta?.page ??
              currentPage
          );

        setLivraisons(items);
        setTotal(totalResponse);
        setPages(pagesResponse);
        setPage(pageResponse);
      } catch (err) {
        console.error(
          'Erreur chargement livraisons :',
          err
        );

        setError(
          err?.message ||
            'Erreur lors du chargement des livraisons.'
        );

        setLivraisons([]);
        setTotal(0);
        setPages(1);
      } finally {
        setLoading(false);
      }
    },
    [
      token,
      page,
      statut,
      startDate,
      endDate,
      sortOrder,
    ]
  );

  // =========================================================
  // CHARGEMENT AUTOMATIQUE
  // =========================================================

  useEffect(() => {
    charger();
  }, [
    token,
    page,
    statut,
    startDate,
    endDate,
    sortOrder,
  ]);

  // =========================================================
  // PAGINATION
  // =========================================================

  const changerPage = useCallback(
    (nouvellePage) => {
      if (
        nouvellePage < 1 ||
        nouvellePage > pages
      ) {
        return;
      }

      setPage(nouvellePage);
    },
    [pages]
  );

  // =========================================================
  // FILTRE STATUT
  // =========================================================

  const changerStatut =
    useCallback((value) => {
      setPage(1);
      setStatut(value);
    }, []);

  // =========================================================
  // DATE DEBUT
  // =========================================================

  const changerStartDate =
    useCallback((value) => {
      setPage(1);
      setStartDate(value);
    }, []);

  // =========================================================
  // DATE FIN
  // =========================================================

  const changerEndDate =
    useCallback((value) => {
      setPage(1);
      setEndDate(value);
    }, []);

  // =========================================================
  // TRI
  // =========================================================

  const inverserTri =
    useCallback(() => {
      setPage(1);

      setSortOrder(
        (prev) =>
          prev === 'desc'
            ? 'asc'
            : 'desc'
      );
    }, []);

  // =========================================================
  // RESET FILTRES
  // =========================================================

  const reinitialiserFiltres =
    useCallback(() => {
      setPage(1);
      setStatut('');
      setStartDate('');
      setEndDate('');
      setSortOrder('desc');
    }, []);

  // =========================================================
  // STATUT LIVRAISON
  // =========================================================

  const updateStatut = useCallback(
    async (
      id,
      nouveauStatut
    ) => {
      setIsProcessing(true);
      setError(null);

      try {
        const updated =
          await apiUpdateStatut(
            id,
            nouveauStatut,
            token
          );

        setLivraisons(
          (prev) =>
            prev.map(
              (livraison) =>
                livraison.id === id
                  ? updated
                  : livraison
            )
        );

        return updated;
      } catch (err) {
        setError(
          err?.message ||
            'Erreur lors de la mise à jour du statut.'
        );

        throw err;
      } finally {
        setIsProcessing(false);
      }
    },
    [token]
  );

  // =========================================================
  // INCIDENT
  // =========================================================

  const signalerIncident =
    useCallback(
      async (
        id,
        type,
        description
      ) => {
        setIsProcessing(true);
        setError(null);

        try {
          const updated =
            await apiSignalerIncident(
              id,
              {
                type,
                description,
              },
              token
            );

          setLivraisons(
            (prev) =>
              prev.map(
                (livraison) =>
                  livraison.id === id
                    ? updated
                    : livraison
              )
          );

          return updated;
        } catch (err) {
          setError(
            err?.message ||
              'Erreur lors du signalement de l’incident.'
          );

          throw err;
        } finally {
          setIsProcessing(false);
        }
      },
      [token]
    );

  // =========================================================
  // RESOLUTION INCIDENT
  // =========================================================

  const resoudreIncident =
    useCallback(
      async (
        id,
        resolution
      ) => {
        setIsProcessing(true);
        setError(null);

        try {
          const updated =
            await apiResoudreIncident(
              id,
              resolution,
              token
            );

          setLivraisons(
            (prev) =>
              prev.map(
                (livraison) =>
                  livraison.id === id
                    ? updated
                    : livraison
              )
          );

          return updated;
        } catch (err) {
          setError(
            err?.message ||
              'Erreur lors de la résolution de l’incident.'
          );

          throw err;
        } finally {
          setIsProcessing(false);
        }
      },
      [token]
    );

  // =========================================================
  // CREATION
  // =========================================================

  const createLivraison =
    useCallback(
      async (data) => {
        setIsProcessing(true);
        setError(null);

        try {
          const nouvelle =
            await create(
              data,
              token
            );

          /*
           * On recharge la page courante
           * pour conserver une pagination
           * cohérente avec le serveur.
           */
          await charger();

          return nouvelle;
        } catch (err) {
          setError(
            err?.message ||
              'Erreur lors de la création de la livraison.'
          );

          throw err;
        } finally {
          setIsProcessing(false);
        }
      },
      [
        token,
        charger,
      ]
    );

  return {
    livraisons,

    total,
    page,
    pages,
    limite:
      LIVRAISONS_PAR_PAGE,

    loading,
    error,
    isProcessing,

    statut,
    startDate,
    endDate,
    sortOrder,

    charger,

    changerPage,
    changerStatut,

    changerStartDate,
    changerEndDate,

    inverserTri,
    reinitialiserFiltres,

    updateStatut,
    signalerIncident,
    resoudreIncident,
    createLivraison,
  };
}