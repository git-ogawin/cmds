import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { useAuth } from '@/auth/useAuth';
import { ventesApi } from '@/api/ventes';
import { useNavigate } from 'react-router-dom';
import { magasinsApi } from '@/api/magasins';

import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  WalletCards,
  Store,
} from 'lucide-react';

import StatCard from '@/components/shared/StatCard';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

/* =========================================================
   UTILITAIRES
   ========================================================= */

function montant(value) {
  return `${Number(
    value || 0
  ).toLocaleString('fr-FR')} F`;
}

const STATUTS = [
  {
    value: '',
    label: 'Tous les statuts',
  },
  {
    value: 'commandee',
    label: 'Commandée',
  },
  {
    value: 'payee',
    label: 'Payée',
  },
  {
    value: 'livree',
    label: 'Livrée',
  },
  {
    value: 'annulee',
    label: 'Annulée',
  },
  {
    value: 'incident',
    label: 'Incident',
  },
];

function statutLabel(value) {
  return (
    STATUTS.find(
      (item) => item.value === value
    )?.label || value
  );
}

function statutClasses(value) {
  switch (value) {
    case 'payee':
      return 'border-success/30 bg-success/10 text-success';

    case 'livree':
      return 'border-primary/30 bg-primary/10 text-primary';

    case 'annulee':
      return 'border-destructive/30 bg-destructive/10 text-destructive';

    case 'incident':
      return 'border-warning/30 bg-warning/10 text-warning';

    case 'commandee':
      return 'border-warning/30 bg-warning/10 text-warning';

    default:
      return 'border-muted bg-muted text-muted-foreground';
  }
}

function formatDate(value) {
  if (!value) {
    return '—';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString(
    'fr-FR'
  );
}

/* =========================================================
   PAGE
   ========================================================= */

export default function HistoriqueVentesPage() {
  const { token, user } = useAuth();
  const isAdmin =
    user?.roles?.includes('ROLE_ADMIN') === true;

  const navigate = useNavigate();

  const [ventes, setVentes] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [exporting, setExporting] =
    useState(false);

  const [error, setError] =
    useState(null);

  const [page, setPage] =
    useState(1);

  const [meta, setMeta] =
    useState({
      total: 0,
      pages: 1,
      page: 1,
      limit: 15,
    });

  const [summary, setSummary] =
    useState({
      nombreVentes: 0,
      montantTotal: 0,
    });

  const [startDate, setStartDate] =
    useState('');

  const [endDate, setEndDate] =
    useState('');

  const [statut, setStatut] =
    useState('');

  const [type, setType] = useState('');

  const [magasins, setMagasins] = useState([]);
  const [magasinId, setMagasinId] = useState('');
  const [loadingMagasins, setLoadingMagasins] = useState(false);

  const magasinSelectionne = useMemo(
    () =>
      magasins.find(
        (magasin) =>
          String(magasin.id) === String(magasinId)
      ) || null,
    [magasins, magasinId]
  );

  const [montantMin, setMontantMin] =
    useState('');

  const [montantMax, setMontantMax] =
    useState('');

  const [sortBy, setSortBy] =
    useState('date');

  const [sortOrder, setSortOrder] =
    useState('desc');

  /* =======================================================
     CHARGEMENT
     ======================================================= */

  const charger = useCallback(
    async (silencieux = false) => {
      if (!token) {
        return;
      }

      if (silencieux) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError(null);

      try {
        const response =
          await ventesApi.list(
            token,
            {
              statut:
                statut || undefined,

              type: 
                type || undefined,

              magasinId:
                isAdmin && magasinId
                  ? magasinId
                  : undefined,

              startDate:
                startDate || undefined,

              endDate:
                endDate || undefined,

              montantMin:
                montantMin || undefined,

              montantMax:
                montantMax || undefined,

              sortBy,
              sortOrder,

              page,
              limit: 15,
            }
          );

        setVentes(
          Array.isArray(
            response?.items
          )
            ? response.items
            : []
        );

        setMeta({
          total: Number(
            response?.meta?.total || 0
          ),

          pages: Number(
            response?.meta?.pages || 1
          ),

          page: Number(
            response?.meta?.page || page
          ),

          limit: Number(
            response?.meta?.limit || 15
          ),
        });

        setSummary({
          nombreVentes: Number(
            response?.summary
              ?.nombreVentes || 0
          ),

          montantTotal: Number(
            response?.summary
              ?.montantTotal || 0
          ),
        });
      } catch (err) {
        setError(
          err?.message ||
            'Erreur lors du chargement des ventes.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [
      token,
      isAdmin,
      magasinId,
      statut,
      type,
      startDate,
      endDate,
      montantMin,
      montantMax,
      sortBy,
      sortOrder,
      page,
    ]
  );

  useEffect(() => {
    charger();
  }, [charger]);

  /* =======================================================
     DESCRIPTION PÉRIODE
     ======================================================= */

useEffect(() => {
  if (!token || !isAdmin) {
    setMagasins([]);
    setMagasinId('');
    return;
  }

  let ignore = false;

  const chargerMagasins = async () => {
    setLoadingMagasins(true);

    try {
      const response = await magasinsApi.getAll(token);

      const liste = Array.isArray(response)
        ? response
        : response?.items;

      if (!Array.isArray(liste)) {
        throw new Error(
          'Format de réponse invalide lors du chargement des magasins.'
        );
      }

      if (!ignore) {
        setMagasins(
          liste.filter(
            (magasin) => magasin?.id && magasin?.nom
          )
        );
      }
    } catch (err) {
      if (!ignore) {
        setError(
          err?.message ||
            'Impossible de charger les magasins.'
        );
      }
    } finally {
      if (!ignore) {
        setLoadingMagasins(false);
      }
    }
  };

  chargerMagasins();

  return () => {
    ignore = true;
  };
}, [token, isAdmin]);

  const periodeDescription =
    useMemo(() => {
      if (
        startDate &&
        endDate
      ) {
        return `Du ${
          new Date(
            `${startDate}T00:00:00`
          ).toLocaleDateString(
            'fr-FR'
          )
        } au ${
          new Date(
            `${endDate}T00:00:00`
          ).toLocaleDateString(
            'fr-FR'
          )
        }`;
      }

      if (startDate) {
        return `À partir du ${
          new Date(
            `${startDate}T00:00:00`
          ).toLocaleDateString(
            'fr-FR'
          )
        }`;
      }

      if (endDate) {
        return `Jusqu'au ${
          new Date(
            `${endDate}T00:00:00`
          ).toLocaleDateString(
            'fr-FR'
          )
        }`;
      }

      return 'Toutes les ventes';
    }, [
      startDate,
      endDate,
    ]);

  /* =======================================================
     PAGINATION
     ======================================================= */

  const changerPage = (
    nouvellePage
  ) => {
    if (
      nouvellePage < 1 ||
      nouvellePage > meta.pages
    ) {
      return;
    }

    setPage(nouvellePage);
  };

  /* =======================================================
     RÉINITIALISATION
     ======================================================= */

  const reinitialiserFiltres =
    () => {
      setStartDate('');
      setEndDate('');
      setStatut('');
      setType('');
      setMagasinId('');
      setMontantMin('');
      setMontantMax('');
      setSortBy('date');
      setSortOrder('desc');
      setPage(1);
    };

  /* =======================================================
     EXPORT PDF
     ======================================================= */

  const exporterPdf = async () => {
    if (!token || exporting) {
      return;
    }

    try {
      setExporting(true);
      setError(null);

      const params =
        new URLSearchParams();

      if (statut) {
        params.append(
          'statut',
          statut
        );
      }

      if (type) {
      params.append('type', type);
    }

      if (isAdmin && magasinId) {
        params.append('magasinId', magasinId);
      }

      if (startDate) {
        params.append(
          'startDate',
          startDate
        );
      }

      if (endDate) {
        params.append(
          'endDate',
          endDate
        );
      }

      if (montantMin) {
        params.append(
          'montantMin',
          montantMin
        );
      }

      if (montantMax) {
        params.append(
          'montantMax',
          montantMax
        );
      }

      params.append(
        'sortBy',
        sortBy
      );

      params.append(
        'sortOrder',
        sortOrder
      );

     const API_BASE_URL =
      import.meta.env.VITE_API_BASE_URL;

    const response = await fetch(
      `${API_BASE_URL}/ventes/export/pdf?${params.toString()}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/pdf',
        },
      }
    );

      if (!response.ok) {
        let message =
          'Impossible de générer le PDF.';

        try {
          const data =
            await response.json();

          message =
            data?.message ||
            message;
        } catch {
          // Le serveur peut retourner
          // une réponse non JSON.
        }

        throw new Error(
          message
        );
      }

      const blob =
        await response.blob();

      const url =
        window.URL.createObjectURL(
          blob
        );

      const link =
        document.createElement(
          'a'
        );

      link.href = url;

      const suffixStart =
        startDate ||
        'debut';

      const suffixEnd =
        endDate ||
        'fin';

      link.download =
        `ventes-${suffixStart}-${suffixEnd}.pdf`;

      document.body.appendChild(
        link
      );

      link.click();

      link.remove();

      window.URL.revokeObjectURL(
        url
      );
    } catch (err) {
      setError(
        err?.message ||
          'Erreur lors de l’export PDF.'
      );
    } finally {
      setExporting(false);
    }
  };

  const statutActif =
    statut || 'Tous';

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">

      {/* ===================================================
          HEADER
      =================================================== */}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

        <div>
          <div className="flex items-center gap-2">

            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <FileText className="h-5 w-5" />
            </div>

            <div>
              <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
                Historique des ventes
              </h1>

              <p className="mt-1 text-sm text-muted-foreground">
                Consultez et contrôlez les ventes
                de votre magasin.
              </p>
            </div>

          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
  
  <Button
    type="button"
    variant="outline"
    onClick={() => charger(true)}
    disabled={refreshing || exporting}
    className="w-full gap-2 sm:w-auto"
  >
    <RefreshCw
      className={
        refreshing
          ? 'h-4 w-4 animate-spin'
          : 'h-4 w-4'
      }
    />
    Actualiser
  </Button>

  <Button
    type="button"
    onClick={exporterPdf}
    disabled={exporting || loading}
    className="w-full gap-2 sm:w-auto"
  >
    {exporting ? (
      <>
        <Loader2 className="h-4 w-4 animate-spin" />
        Génération...
      </>
    ) : (
      <>
        <Download className="h-4 w-4" />
        Exporter PDF
      </>
    )}
  </Button>
</div>

      </div>

      {/* ===================================================
          KPI
      =================================================== */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">

        <StatCard
          title="Ventes"
          value={
            summary.nombreVentes
          }
          icon={FileText}
          variant="default"
        />

        <StatCard
          title="Montant total"
          value={montant(
            summary.montantTotal
          )}
          icon={WalletCards}
          variant="success"
        />

        <StatCard
          title="Statut"
          value={statutActif}
          icon={CalendarDays}
          variant="warning"
        />

        {isAdmin && (
        <StatCard
          title="Magasin"
          value={magasinSelectionne?.nom || 'Tous'}
          icon={Store}
          variant="default"
        />
      )}

      </div>

      {/* ===================================================
          FILTRES
      =================================================== */}

      <Card className="overflow-hidden shadow-sm">

        <CardHeader className="border-b bg-muted/20">

          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5 text-primary" />
            Filtres et recherche
          </CardTitle>

        </CardHeader>

        <CardContent className="p-4 sm:p-6">

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">

            {/* DATE DÉBUT */}
            <div className="space-y-2">

              <label className="text-xs font-semibold text-muted-foreground">
                Date de début
              </label>

              <Input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(
                    e.target.value
                  );
                  setPage(1);
                }}
              />

            </div>

            {/* DATE FIN */}
            <div className="space-y-2">

              <label className="text-xs font-semibold text-muted-foreground">
                Date de fin
              </label>

              <Input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(
                    e.target.value
                  );
                  setPage(1);
                }}
              />

            </div>

            {/* STATUT */}
            <div className="space-y-2">

              <label className="text-xs font-semibold text-muted-foreground">
                Statut
              </label>

              <select
                value={statut}
                onChange={(e) => {
                  setStatut(
                    e.target.value
                  );
                  setPage(1);
                }}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm"
              >
                {STATUTS.map(
                  (item) => (
                    <option
                      key={
                        item.value
                      }
                      value={
                        item.value
                      }
                    >
                      {
                        item.label
                      }
                    </option>
                  )
                )}
              </select>

            </div>

            {/* MAGASIN — ADMIN UNIQUEMENT */}
            {isAdmin && (
              <div className="space-y-2">
                <label className="text-xs font-semibold text-muted-foreground">
                  Magasin
                </label>

                <select
                  value={magasinId}
                  disabled={loadingMagasins}
                  onChange={(e) => {
                    setMagasinId(e.target.value);
                    setPage(1);
                  }}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="">
                    Tous les magasins
                  </option>

                  {magasins.map((magasin) => (
                    <option
                      key={magasin.id}
                      value={magasin.id}
                    >
                      {magasin.nom}
                    </option>
                  ))}
                </select>

                {loadingMagasins && (
                  <p className="text-xs text-muted-foreground">
                    Chargement des magasins...
                  </p>
                )}
              </div>
            )}

            {/* TYPE DE VENTE */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground">
                Type de vente
              </label>

              <select
                value={type}
                onChange={(e) => {
                  setType(e.target.value);
                  setPage(1);
                }}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm"
              >
                <option value="">Tous les types</option>
                <option value="detail">Détail</option>
                <option value="gros">Gros</option>
              </select>
            </div>

            {/* MONTANT MIN */}
            <div className="space-y-2">

              <label className="text-xs font-semibold text-muted-foreground">
                Montant minimum
              </label>

              <Input
                type="number"
                min="0"
                inputMode="decimal"
                placeholder="0"
                value={montantMin}
                onChange={(e) => {
                  setMontantMin(
                    e.target.value
                  );
                  setPage(1);
                }}
              />

            </div>

            {/* MONTANT MAX */}
            <div className="space-y-2">

              <label className="text-xs font-semibold text-muted-foreground">
                Montant maximum
              </label>

              <Input
                type="number"
                min="0"
                inputMode="decimal"
                placeholder="∞"
                value={montantMax}
                onChange={(e) => {
                  setMontantMax(
                    e.target.value
                  );
                  setPage(1);
                }}
              />

            </div>

            {/* TRI */}
            <div className="space-y-2">

              <label className="text-xs font-semibold text-muted-foreground">
                Trier par
              </label>

              <div className="flex gap-2">

                <select
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(
                      e.target.value
                    );
                    setPage(1);
                  }}
                  className="h-10 flex-1 rounded-md border border-input bg-background px-3 text-sm shadow-sm"
                >

                  <option value="date">
                    Date
                  </option>

                  <option value="montant">
                    Montant
                  </option>

                  <option value="numero">
                    Numéro
                  </option>

                  <option value="statut">
                    Statut
                  </option>

                </select>

                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() =>
                    setSortOrder(
                      (prev) =>
                        prev ===
                        'desc'
                          ? 'asc'
                          : 'desc'
                    )
                  }
                  title={
                    sortOrder ===
                    'desc'
                      ? 'Ordre décroissant'
                      : 'Ordre croissant'
                  }
                >
                  {sortOrder ===
                  'desc' ? (
                    <ArrowDown className="h-4 w-4" />
                  ) : (
                    <ArrowUp className="h-4 w-4" />
                  )}
                </Button>

              </div>

            </div>

          </div>

          {/* RÉSUMÉ FILTRES */}
          <div className="mt-5 flex flex-col gap-3 rounded-xl border bg-muted/20 p-3 sm:flex-row sm:items-center sm:justify-between">

            <div className="min-w-0">

              <p className="text-sm font-medium">
                {periodeDescription}
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                {meta.total}{' '}
                vente
                {meta.total > 1
                  ? 's'
                  : ''}{' '}
                correspondant
                {meta.total > 1
                  ? ' aux critères.'
                  : ' au critère.'}
              </p>

            </div>

            <Button
              type="button"
              variant="ghost"
              onClick={
                reinitialiserFiltres
              }
              className="w-full sm:w-auto"
            >
              Réinitialiser
            </Button>

          </div>

        </CardContent>
      </Card>

      {/* ===================================================
          ERREUR
      =================================================== */}

      {error && (
        <Card className="border-destructive/30 bg-destructive/10">
          <CardContent className="flex items-center gap-2 p-4 text-sm text-destructive">

            <AlertCircle className="h-4 w-4 shrink-0" />

            {error}

          </CardContent>
        </Card>
      )}

      {/* ===================================================
          LISTE DES VENTES
      =================================================== */}

      <Card className="overflow-hidden shadow-sm">

        <CardHeader className="border-b bg-muted/20">

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">

            <div>

              <CardTitle>
                Ventes
              </CardTitle>

              <p className="mt-1 text-xs text-muted-foreground">
                {meta.total} vente
                {meta.total > 1
                  ? 's'
                  : ''}{' '}
                correspondant
                {meta.total > 1
                  ? ' aux filtres.'
                  : ' au filtre.'}
              </p>

            </div>

            <Badge
              variant="outline"
              className={
                statut === ''
                  ? ''
                  : statutClasses(
                      statut
                    )
              }
            >
              {statutLabel(
                statut
              )}
            </Badge>

          </div>

        </CardHeader>

        <CardContent className="p-0">

          {/* CHARGEMENT */}
          {loading ? (

            <div className="flex justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>

          ) : ventes.length === 0 ? (

            /* VIDE */
            <div className="py-16 text-center">

              <FileText className="mx-auto h-10 w-10 text-muted-foreground/30" />

              <p className="mt-3 font-semibold">
                Aucune vente trouvée
              </p>

              <p className="mt-1 text-sm text-muted-foreground">
                Modifiez les critères
                de recherche.
              </p>

            </div>

          ) : (

            <>

              {/* =========================================
                  MOBILE
              ========================================= */}

              <div className="divide-y md:hidden">

                {ventes.map(
                  (vente) => (

                    <div
                      key={vente.id}
                      className="p-4 transition-colors hover:bg-muted/40 active:bg-muted/60"
                    >

                      <div className="mt-4 flex items-end justify-between gap-3">

                        <div className="flex flex-wrap gap-5">

                          <div>
                            <p className="text-xs text-muted-foreground">
                              Type
                            </p>

                            <p className="text-sm font-medium capitalize">
                              {vente.type}
                            </p>
                          </div>

                          {isAdmin && (
                            <div>
                              <p className="text-xs text-muted-foreground">
                                Magasin
                              </p>

                              <p className="text-sm font-medium">
                                {vente.magasin?.nom || '—'}
                              </p>
                            </div>
                          )}

                        </div>

                        <p className="text-xl font-black tabular-nums text-primary">
                          {montant(vente.montantTotal)}
                        </p>

                      </div>

                    </div>

                  )
                )}

              </div>

              {/* =========================================
                  DESKTOP
              ========================================= */}

              <div className="hidden overflow-x-auto md:block">

                <table className="w-full">

                  <thead className="border-b bg-muted/30">

                    <tr>

                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide">
                        Date
                      </th>

                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide">
                        Numéro
                      </th>

                      {isAdmin && (
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide">
                        Magasin
                      </th>
                    )}

                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide">
                        Type
                      </th>

                      <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide">
                        Statut
                      </th>

                      <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide">
                        Prix total
                      </th>

                    </tr>

                  </thead>

                  <tbody className="divide-y">

                    {ventes.map(
                      (vente) => (

                        <tr
                          key={vente.id}
                          className="transition-colors hover:bg-muted/30"
                        >

                          <td className="whitespace-nowrap px-4 py-4 text-sm">
                            {formatDate(
                              vente.date
                            )}
                          </td>

                          <td className="px-4 py-4 font-mono font-semibold">
                            {vente.numero}
                          </td>

                            {isAdmin && (
                            <td className="px-4 py-4 text-sm">
                              {vente.magasin?.nom || '—'}
                            </td>
                          )}

                          <td className="px-4 py-4 text-sm capitalize">
                            {vente.type}
                          </td>

                          <td className="px-4 py-4 text-center">

                            <Badge
                              variant="outline"
                              className={statutClasses(
                                vente.statut
                              )}
                            >
                              {statutLabel(
                                vente.statut
                              )}
                            </Badge>

                          </td>

                          <td className="px-4 py-4 text-right font-black tabular-nums text-primary">
                            {montant(
                              vente.montantTotal
                            )}
                          </td>

                        </tr>

                      )
                    )}

                  </tbody>

                </table>

              </div>

              {/* =========================================
                  PAGINATION
              ========================================= */}

              {meta.pages > 1 && (

                <div className="flex flex-col gap-3 border-t p-4 sm:flex-row sm:items-center sm:justify-between">

                  <p className="text-sm text-muted-foreground">
                    Page {meta.page} sur{' '}
                    {meta.pages}
                  </p>

                  <div className="flex items-center justify-center gap-2">

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        changerPage(
                          page - 1
                        )
                      }
                      disabled={
                        page <= 1
                      }
                    >
                      <ChevronLeft className="h-4 w-4" />

                      <span className="hidden sm:inline">
                        Précédent
                      </span>
                    </Button>

                    <div className="flex h-9 min-w-10 items-center justify-center rounded-md border px-3 text-sm font-semibold">
                      {page}
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        changerPage(
                          page + 1
                        )
                      }
                      disabled={
                        page >=
                        meta.pages
                      }
                    >
                      <span className="hidden sm:inline">
                        Suivant
                      </span>

                      <ChevronRight className="h-4 w-4" />
                    </Button>

                  </div>

                </div>

              )}

            </>

          )}

        </CardContent>

      </Card>

      {/* ===================================================
          ANIMATION
      =================================================== */}

      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(10px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

    </div>
  );
}