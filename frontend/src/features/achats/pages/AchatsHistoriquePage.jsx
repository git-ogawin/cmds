import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { useAuth } from '@/auth/useAuth';
import { achatsApi } from '@/api/achats';

import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Package,
  RefreshCw,
  ShoppingBag,
  Truck,
  Wallet,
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

import { AchatDetailModal } from '../components/AchatDetailModal';

const LIMIT = 12;

function montant(value) {
  return `${Number(
    value || 0
  ).toLocaleString('fr-FR')} F`;
}

export default function AchatsHistoriquePage({
  onRetour,
}) {
  const { token } = useAuth();

  const [achats, setAchats] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState(null);

  const [
    achatSelectionne,
    setAchatSelectionne,
  ] = useState(null);

  const [page, setPage] =
    useState(1);

  const [meta, setMeta] =
    useState({
      total: 0,
      page: 1,
      limit: LIMIT,
      pages: 1,
    });

  const [
    kpis,
    setKpis,
  ] = useState({
    total: 0,
    nombreAchats: 0,
    nombreLignes: 0,
    nombreFournisseurs: 0,
  });

  const [
    startDate,
    setStartDate,
  ] = useState('');

  const [
    endDate,
    setEndDate,
  ] = useState('');

  const [periodeAppliquee, setPeriodeAppliquee] =
    useState({
      startDate: '',
      endDate: '',
    });

  const [sortOrder, setSortOrder] =
    useState('desc');

  /*
   * ---------------------------------------------------------
   * CHARGEMENT PAGINÉ
   * ---------------------------------------------------------
   */
  const charger = useCallback(
    async (
      prochainePage = page,
      prochainePeriode = periodeAppliquee
    ) => {
      setLoading(true);
      setError(null);

      try {
        const params =
          new URLSearchParams();

        params.set(
          'page',
          String(
            prochainePage
          )
        );

        params.set(
          'limit',
          String(LIMIT)
        );

        if (
          prochainePeriode.startDate
        ) {
          params.set(
            'startDate',
            prochainePeriode.startDate
          );
        }

        if (
          prochainePeriode.endDate
        ) {
          params.set(
            'endDate',
            prochainePeriode.endDate
          );
        }

        const data =
          await achatsApi.list(
            token,
            params
          );

        setAchats(
          Array.isArray(
            data?.items
          )
            ? data.items
            : []
        );

        setMeta(
          data?.meta || {
            total: 0,
            page: prochainePage,
            limit: LIMIT,
            pages: 1,
          }
        );

        setKpis(
          data?.kpis || {
            total: 0,
            nombreAchats: 0,
            nombreLignes: 0,
            nombreFournisseurs: 0,
          }
        );
      } catch (err) {
        setError(
          err?.message ||
            'Erreur lors du chargement des achats.'
        );
      } finally {
        setLoading(false);
      }
    },
    [
      token,
      page,
      periodeAppliquee,
    ]
  );

  useEffect(() => {
    charger(
      page,
      periodeAppliquee
    );
  }, [
    page,
    periodeAppliquee,
  ]);

  /*
   * ---------------------------------------------------------
   * TRI DE LA PAGE COURANTE
   * ---------------------------------------------------------
   */
  const achatsTries =
    useMemo(() => {
      return [...achats].sort(
        (a, b) => {
          const dateA =
            new Date(
              a.date
            ).getTime();

          const dateB =
            new Date(
              b.date
            ).getTime();

          return sortOrder ===
            'desc'
            ? dateB - dateA
            : dateA - dateB;
        }
      );
    }, [
      achats,
      sortOrder,
    ]);

  /*
   * ---------------------------------------------------------
   * APPLICATION DE LA PÉRIODE
   * ---------------------------------------------------------
   */
  const appliquerPeriode = () => {
    if (
      startDate &&
      endDate &&
      startDate > endDate
    ) {
      setError(
        'La date de début ne peut pas être après la date de fin.'
      );

      return;
    }

    setError(null);

    setPage(1);

    setPeriodeAppliquee({
      startDate,
      endDate,
    });
  };

  /*
   * ---------------------------------------------------------
   * RESET
   * ---------------------------------------------------------
   */
  const reinitialiserPeriode =
    () => {
      setStartDate('');
      setEndDate('');

      setPage(1);

      setPeriodeAppliquee({
        startDate: '',
        endDate: '',
      });
    };

  /*
   * ---------------------------------------------------------
   * NAVIGATION
   * ---------------------------------------------------------
   */
  const allerPage = (
    nouvellePage
  ) => {
    if (
      nouvellePage < 1 ||
      nouvellePage >
        meta.pages
    ) {
      return;
    }

    setPage(
      nouvellePage
    );
  };

  /*
   * ---------------------------------------------------------
   * RÉSUMÉ AFFICHAGE
   * ---------------------------------------------------------
   */
  const debut =
    meta.total === 0
      ? 0
      : (meta.page - 1) *
          meta.limit +
        1;

  const fin =
    Math.min(
      meta.page *
        meta.limit,
      meta.total
    );

  return (
    <div className="space-y-6">

      {/* =====================================================
          HEADER
      ===================================================== */}

      <div className="
        flex
        flex-col
        gap-4
        lg:flex-row
        lg:items-center
        lg:justify-between
      ">

        <div>

          <div className="flex items-center gap-3">

            {onRetour && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={
                  onRetour
                }
                className="shrink-0"
              >
                <ChevronLeft className="h-5 w-5" />
              </Button>
            )}

            <div className="
              flex
              h-12
              w-12
              shrink-0
              items-center
              justify-center
              rounded-2xl
              bg-primary/10
              text-primary
            ">
              <Truck className="h-6 w-6" />
            </div>

            <div>
              <h1 className="text-2xl font-black tracking-tight">
                Historique des achats
              </h1>

              <p className="mt-1 text-sm text-muted-foreground">
                Consultez les approvisionnements
                du magasin central.
              </p>
            </div>

          </div>

        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() =>
            charger(
              page,
              periodeAppliquee
            )
          }
          disabled={loading}
          className="w-full gap-2 sm:w-auto"
        >
          <RefreshCw
            className={
              loading
                ? 'h-4 w-4 animate-spin'
                : 'h-4 w-4'
            }
          />
          Actualiser
        </Button>

      </div>

      {/* =====================================================
          FILTRE PÉRIODE
      ===================================================== */}

      <Card className="
        overflow-hidden
        border-primary/10
        shadow-sm
      ">

        <CardContent className="p-4 sm:p-5">

          <div className="
            grid
            gap-4
            lg:grid-cols-[1fr_1fr_auto]
            lg:items-end
          ">

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Date de début
              </label>

              <Input
                type="date"
                value={startDate}
                onChange={(e) =>
                  setStartDate(
                    e.target.value
                  )
                }
                className="mt-1.5 h-11 bg-background"
              />
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Date de fin
              </label>

              <Input
                type="date"
                value={endDate}
                onChange={(e) =>
                  setEndDate(
                    e.target.value
                  )
                }
                className="mt-1.5 h-11 bg-background"
              />
            </div>

            <div className="
              flex
              flex-col
              gap-2
              sm:flex-row
              lg:flex-col
              2xl:flex-row
            ">

              <Button
                type="button"
                onClick={
                  appliquerPeriode
                }
                className="gap-2"
              >
                <CalendarDays className="h-4 w-4" />
                Appliquer
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={
                  reinitialiserPeriode
                }
              >
                Réinitialiser
              </Button>

            </div>

          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">

            <div className="text-xs text-muted-foreground">
              {periodeAppliquee.startDate ||
              periodeAppliquee.endDate ? (
                <>
                  Période :
                  {' '}
                  <strong>
                    {periodeAppliquee.startDate ||
                      '...'}
                  </strong>
                  {' → '}
                  <strong>
                    {periodeAppliquee.endDate ||
                      '...'}
                  </strong>
                </>
              ) : (
                'Toutes les périodes'
              )}
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() =>
                setSortOrder(
                  (prev) =>
                    prev === 'desc'
                      ? 'asc'
                      : 'desc'
                )
              }
              className="gap-2 self-start sm:self-auto"
            >
              {sortOrder ===
              'desc' ? (
                <>
                  <ArrowDown className="h-4 w-4" />
                  Plus récents
                </>
              ) : (
                <>
                  <ArrowUp className="h-4 w-4" />
                  Plus anciens
                </>
              )}
            </Button>

          </div>

        </CardContent>
      </Card>

      {/* =====================================================
          KPI
      ===================================================== */}

      <div className="
        grid
        grid-cols-1
        gap-4
        sm:grid-cols-2
        lg:grid-cols-3
        2xl:grid-cols-5
      ">

        <StatCard
          title="Montant des achats"
          value={montant(
            kpis.total
          )}
          icon={Wallet}
          variant="default"
        />

        <StatCard
          title="Nombre d'achats"
          value={
            kpis.nombreAchats
          }
          icon={ShoppingBag}
          variant="success"
        />

        <StatCard
          title="Produits reçus"
          value={
            kpis.nombreLignes
          }
          icon={Package}
          variant="warning"
        />

        <StatCard
          title="Fournisseurs"
          value={
            kpis.nombreFournisseurs
          }
          icon={Truck}
          variant="default"
        />

      </div>

      {/* =====================================================
          ERREUR
      ===================================================== */}

      {error && (
        <Card className="
          border-destructive/30
          bg-destructive/10
          animate-[fadeInUp_.25s_ease-out]
        ">
          <CardContent className="flex items-center gap-2 p-4 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </CardContent>
        </Card>
      )}

      {/* =====================================================
          LISTE
      ===================================================== */}

      <Card className="
        overflow-hidden
        shadow-sm
      ">

        <CardHeader className="border-b">

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">

            <div>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5 text-primary" />
                Approvisionnements
              </CardTitle>

              {!loading &&
                meta.total > 0 && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Affichage {debut}–
                    {fin} sur{' '}
                    {meta.total}
                  </p>
                )}
            </div>

          </div>

        </CardHeader>

        <CardContent className="p-4 sm:p-6">

          {loading ? (
            <div className="flex justify-center py-16">
              <div className="
                h-10
                w-10
                rounded-full
                border-4
                border-primary/20
                border-t-primary
                animate-spin
              " />
            </div>
          ) : achatsTries.length === 0 ? (

            <div className="
              py-20
              text-center
              text-muted-foreground
            ">

              <div className="
                mx-auto
                mb-4
                flex
                h-16
                w-16
                items-center
                justify-center
                rounded-2xl
                bg-muted
              ">
                <Package className="h-8 w-8 opacity-40" />
              </div>

              <p className="font-semibold">
                Aucun achat trouvé
              </p>

              <p className="mt-1 text-sm">
                Aucune réception ne correspond
                à cette période.
              </p>

            </div>

          ) : (

            <div className="
              grid
              grid-cols-1
              gap-4
              sm:grid-cols-2
              xl:grid-cols-3
            ">

              {achatsTries.map(
                (
                  achat,
                  index
                ) => (

                  <button
                    type="button"
                    key={
                      achat.id
                    }
                    onClick={() =>
                      setAchatSelectionne(
                        achat.id
                      )
                    }
                    className="
                      group
                      relative
                      overflow-hidden
                      rounded-2xl
                      border
                      bg-card
                      p-5
                      text-left
                      shadow-sm
                      transition-all
                      duration-500
                      hover:-translate-y-1
                      hover:border-primary/30
                      hover:shadow-xl
                      active:scale-[0.98]
                    "
                    style={{
                      animation:
                        `fadeInUp .4s ease-out ${index * 40}ms both`,
                    }}
                  >

                    <div className="
                      absolute
                      inset-x-0
                      top-0
                      h-1
                      bg-primary
                      opacity-0
                      transition-opacity
                      group-hover:opacity-100
                    " />

                    <div className="flex items-start justify-between gap-4">

                      <div className="flex items-center gap-3 min-w-0">

                        <div className="
                          flex
                          h-11
                          w-11
                          shrink-0
                          items-center
                          justify-center
                          rounded-xl
                          bg-primary/10
                          text-primary
                          transition-all
                          duration-300
                          group-hover:bg-primary
                          group-hover:text-primary-foreground
                          group-hover:scale-105
                        ">
                          <Truck className="h-5 w-5" />
                        </div>

                        <div className="min-w-0">

                          <p className="text-xs text-muted-foreground">
                            Fournisseur
                          </p>

                          <p className="truncate font-bold">
                            {
                              achat.fournisseur
                            }
                          </p>

                        </div>

                      </div>

                      <span className="
                        shrink-0
                        rounded-full
                        bg-primary/10
                        px-2.5
                        py-1
                        text-xs
                        font-bold
                        text-primary
                      ">
                        #{debut + index}
                      </span>

                    </div>

                    <div className="mt-5">

                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <CalendarDays className="h-3.5 w-3.5" />

                        {new Date(
                          achat.date
                        ).toLocaleString(
                          'fr-FR'
                        )}
                      </div>

                      <div className="mt-4 flex items-end justify-between gap-3">

                        <span className="text-xs text-muted-foreground">
                          {
                            achat.nombreLignes
                          }{' '}
                          produit
                          {achat.nombreLignes >
                          1
                            ? 's'
                            : ''}
                        </span>

                        <span className="
                          text-xl
                          font-black
                          tabular-nums
                          text-primary
                        ">
                          {montant(
                            achat.montantTotal
                          )}
                        </span>

                      </div>

                    </div>

                    <div className="
                      mt-5
                      h-1
                      w-full
                      overflow-hidden
                      rounded-full
                      bg-muted
                    ">
                      <div className="
                        h-full
                        w-1/4
                        rounded-full
                        bg-primary
                        transition-all
                        duration-500
                        group-hover:w-full
                      " />
                    </div>

                  </button>

                )
              )}

            </div>

          )}

        </CardContent>

        {/* =================================================
            PAGINATION
        ================================================= */}

        {!loading &&
          meta.pages > 1 && (
            <div className="
              flex
              flex-col
              gap-3
              border-t
              p-4
              sm:flex-row
              sm:items-center
              sm:justify-between
            ">

              <p className="text-sm text-muted-foreground">
                Page{' '}
                <strong>
                  {meta.page}
                </strong>{' '}
                sur{' '}
                <strong>
                  {meta.pages}
                </strong>
              </p>

              <div className="flex items-center justify-center gap-2">

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    allerPage(
                      meta.page - 1
                    )
                  }
                  disabled={
                    meta.page === 1
                  }
                  className="gap-1"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span className="hidden sm:inline">
                    Précédent
                  </span>
                </Button>

                <div className="
                  flex
                  h-9
                  min-w-10
                  items-center
                  justify-center
                  rounded-md
                  border
                  bg-muted/30
                  px-3
                  text-sm
                  font-semibold
                ">
                  {meta.page}
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    allerPage(
                      meta.page + 1
                    )
                  }
                  disabled={
                    meta.page ===
                    meta.pages
                  }
                  className="gap-1"
                >
                  <span className="hidden sm:inline">
                    Suivant
                  </span>
                  <ChevronRight className="h-4 w-4" />
                </Button>

              </div>

            </div>
          )}

      </Card>

      <AchatDetailModal
        achatId={
          achatSelectionne
        }
        open={
          !!achatSelectionne
        }
        onOpenChange={(
          open
        ) => {
          if (!open) {
            setAchatSelectionne(
              null
            );
          }
        }}
      />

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