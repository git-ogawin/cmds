import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { Link } from 'react-router-dom';

import { useAuth } from '@/auth/useAuth';
import { ventesApi } from '@/api/ventes';

import {
  AlertCircle,
  CheckCircle,
  Clock3,
  FileText,
  Loader2,
  Package,
  RefreshCw,
  UserRound,
  WalletCards,
} from 'lucide-react';

import {
  Card,
  CardContent,
} from '@/components/ui/card';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

/* =========================================================
   UTILITAIRES
   ========================================================= */

function montant(value) {
  return `${Number(value || 0).toLocaleString('fr-FR')} F`;
}

function statutLabel(statut) {
  const labels = {
    commandee: 'À encaisser',
    payee: 'Payée',
    livree: 'Livrée',
    annulee: 'Annulée',
    incident: 'Incident',
  };

  return labels[statut] || statut;
}

/* =========================================================
   PAGE
   ========================================================= */

export default function EncaissementPage() {
  const { token } = useAuth();

  const [commandes, setCommandes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [processingId, setProcessingId] = useState(null);

  /* =======================================================
     CHARGEMENT DES COMMANDES
     ======================================================= */

  const chargerCommandes = useCallback(
    async (silencieux = false) => {
      if (!token) {
        setCommandes([]);
        setLoading(false);
        return;
      }

      if (silencieux) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError(null);

      try {
        const response = await ventesApi.list(
          token,
          {
            statut: 'commandee',
            page: 1,
            limit: 50,
          }
        );

        setCommandes(
          Array.isArray(response?.items)
            ? response.items
            : []
        );
      } catch (err) {
        setError(
          err?.message ||
            'Erreur lors du chargement des commandes.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token]
  );

  /* =======================================================
     RAFRAÎCHISSEMENT AUTOMATIQUE
     ======================================================= */

  useEffect(() => {
    chargerCommandes();

    const interval = setInterval(() => {
      chargerCommandes(true);
    }, 10000);

    return () => clearInterval(interval);
  }, [chargerCommandes]);

  /* =======================================================
     KPI
     ======================================================= */

  const montantTotalEnAttente = useMemo(
    () =>
      commandes.reduce(
        (total, commande) =>
          total +
          Number(
            commande.montantTotal || 0
          ),
        0
      ),
    [commandes]
  );

  /* =======================================================
     ENCAISSEMENT
     ======================================================= */

  const handleEncaisser = async (id) => {
    if (!id || processingId) {
      return;
    }

    setProcessingId(id);
    setError(null);

    try {
      await ventesApi.encaisser(
        id,
        token
      );

      setCommandes((prev) =>
        prev.filter(
          (commande) =>
            commande.id !== id
        )
      );
    } catch (err) {
      setError(
        err?.message ||
          "Erreur lors de l'encaissement."
      );
    } finally {
      setProcessingId(null);
    }
  };

  /* =======================================================
     CHARGEMENT
     ======================================================= */

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-6 pb-8">
        <div className="animate-pulse space-y-4">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-muted" />
          <div className="mx-auto h-10 w-72 rounded-xl bg-muted" />
          <div className="h-20 rounded-2xl bg-muted" />
          <div className="h-32 rounded-2xl bg-muted" />
          <div className="h-32 rounded-2xl bg-muted" />
        </div>
      </div>
    );
  }

  /* =======================================================
     RENDU
     ======================================================= */

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 pb-8">

      {/* ===================================================
          HEADER
      =================================================== */}

      <div className="relative overflow-hidden rounded-3xl border bg-card p-6 shadow-sm sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-40 w-40 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-20 h-40 w-40 rounded-full bg-success/10 blur-3xl" />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

          <div className="flex items-center gap-4">

            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-sm">
              <WalletCards className="h-7 w-7" />
            </div>

            <div>
              <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
                Encaissement des commandes
              </h1>

              <p className="mt-1 text-sm text-muted-foreground sm:text-base">
                Validez rapidement les commandes
                en attente de paiement.
              </p>
            </div>

          </div>

          <Button
            type="button"
            variant="outline"
            asChild
            className="w-full shrink-0 gap-2 sm:w-auto"
          >
            <Link to="/app/ventes/historique">
              <FileText className="h-4 w-4" />
              Historique des ventes
            </Link>
          </Button>

        </div>
      </div>

      {/* ===================================================
          KPI
      =================================================== */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

        {/* COMMANDES */}
        <Card className="group overflow-hidden border shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
          <CardContent className="relative p-5 sm:p-6">

            <div className="flex items-center justify-between gap-4">

              <div className="min-w-0">

                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Commandes en attente
                </p>

                <p className="mt-2 text-3xl font-black tabular-nums">
                  {commandes.length}
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  À traiter maintenant
                </p>

              </div>

              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-warning/10 text-warning transition-transform duration-300 group-hover:scale-110">
                <Clock3 className="h-6 w-6" />
              </div>

            </div>

            <div className="mt-4 h-1 overflow-hidden rounded-full bg-muted">
              <div className="h-full w-full rounded-full bg-warning transition-all duration-700" />
            </div>

          </CardContent>
        </Card>

        {/* MONTANT */}
        <Card className="group overflow-hidden border shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
          <CardContent className="relative p-5 sm:p-6">

            <div className="flex items-center justify-between gap-4">

              <div className="min-w-0">

                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Montant à encaisser
                </p>

                <p className="mt-2 break-words text-2xl font-black tabular-nums text-primary sm:text-3xl">
                  {montant(
                    montantTotalEnAttente
                  )}
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  Total des commandes affichées
                </p>

              </div>

              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110">
                <WalletCards className="h-6 w-6" />
              </div>

            </div>

            <div className="mt-4 h-1 overflow-hidden rounded-full bg-muted">
              <div className="h-full w-2/3 rounded-full bg-primary transition-all duration-700 group-hover:w-full" />
            </div>

          </CardContent>
        </Card>

      </div>

      {/* ===================================================
          ACTIONS
      =================================================== */}

      <div className="flex justify-end">

        <Button
          type="button"
          variant="outline"
          onClick={() =>
            chargerCommandes(true)
          }
          disabled={refreshing}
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

      </div>

      {/* ===================================================
          ERREUR
      =================================================== */}

      {error && (
        <Card className="animate-[fadeInUp_0.35s_ease-out] border-destructive/30 bg-destructive/10">
          <CardContent className="flex items-start gap-3 p-4 text-sm text-destructive">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />

            <span>{error}</span>
          </CardContent>
        </Card>
      )}

      {/* ===================================================
          LISTE
      =================================================== */}

      {commandes.length === 0 ? (

        <Card className="overflow-hidden border-dashed shadow-sm">

          <CardContent className="px-6 py-16 text-center">

            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
              <CheckCircle className="h-8 w-8 text-muted-foreground/50" />
            </div>

            <h2 className="text-lg font-bold">
              Aucune commande en attente
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              Toutes les commandes actuellement
              enregistrées ont été encaissées.
            </p>

            <Button
              type="button"
              variant="outline"
              onClick={() =>
                chargerCommandes(true)
              }
              className="mt-5 gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Vérifier à nouveau
            </Button>

          </CardContent>

        </Card>

      ) : (

        <div className="grid gap-4">

          {commandes.map(
            (commande, index) => {

              const estEnTraitement =
                processingId ===
                commande.id;

              return (
                <Card
                  key={commande.id}
                  className="
                    group
                    overflow-hidden
                    border
                    shadow-sm
                    transition-all
                    duration-300
                    hover:-translate-y-1
                    hover:border-primary/30
                    hover:shadow-xl
                    animate-[fadeInUp_0.45s_ease-out]
                  "
                  style={{
                    animationDelay:
                      `${index * 45}ms`,
                  }}
                >

                  {/* Bande supérieure */}
                  <div className="h-1 w-full bg-gradient-to-r from-primary/70 via-primary to-primary/30 opacity-70 transition-opacity duration-300 group-hover:opacity-100" />

                  <CardContent className="p-4 sm:p-6">

                    <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">

                      {/* =================================
                          INFORMATIONS COMMANDE
                      ================================= */}

                      <div className="min-w-0 flex-1">

                        <div className="flex flex-wrap items-center gap-2">

                          <span className="break-all font-mono text-lg font-black sm:text-xl">
                            {commande.numero}
                          </span>

                          <Badge
                            variant="outline"
                            className="border-warning/30 bg-warning/10 text-warning"
                          >
                            {statutLabel(
                              commande.statut
                            )}
                          </Badge>

                        </div>

                        {/* Produits */}
                        <div className="mt-4 flex items-start gap-2">

                          <Package className="mt-0.5 h-4 w-4 shrink-0 text-primary" />

                          <p className="text-sm leading-relaxed text-muted-foreground">

                            {Array.isArray(
                              commande.lignes
                            )
                              ? commande.lignes
                                  .map(
                                    (ligne) =>
                                      `${ligne.quantite} × ${ligne.produit?.nom || 'Produit'}`
                                  )
                                  .join(', ')
                              : 'Aucune ligne'}

                          </p>

                        </div>

                        {/* Client */}
                        {(commande.clientNom ||
                          commande.clientPrenom) && (

                          <div className="mt-3 flex items-center gap-2 text-sm">

                            <UserRound className="h-4 w-4 shrink-0 text-muted-foreground" />

                            <span className="truncate">

                              Client :{' '}

                              <strong>
                                {commande.clientPrenom || ''}
                                {' '}
                                {commande.clientNom || ''}
                              </strong>

                            </span>

                          </div>

                        )}

                        {/* Date */}
                        {commande.date && (
                          <p className="mt-3 text-xs text-muted-foreground">
                            Commande enregistrée le{' '}
                            {new Date(
                              commande.date
                            ).toLocaleString(
                              'fr-FR'
                            )}
                          </p>
                        )}

                      </div>

                      {/* =================================
                          MONTANT + ACTION
                      ================================= */}

                      <div className="flex shrink-0 flex-col items-stretch gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between sm:border-t-0 sm:pt-0 lg:flex-col lg:items-end lg:justify-center">

                        <span className="text-center text-2xl font-black tabular-nums text-primary sm:text-right sm:text-3xl">
                          {montant(
                            commande.montantTotal
                          )}
                        </span>

                        <Button
                          type="button"
                          size="lg"
                          onClick={() =>
                            handleEncaisser(
                              commande.id
                            )
                          }
                          disabled={
                            estEnTraitement
                          }
                          className="
                            min-h-12
                            w-full
                            min-w-[170px]
                            font-bold
                            shadow-md
                            transition-all
                            duration-300
                            hover:scale-[1.02]
                            hover:shadow-lg
                            active:scale-[0.98]
                            sm:w-auto
                          "
                        >

                          {estEnTraitement ? (
                            <>
                              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                              Encaissement...
                            </>
                          ) : (
                            <>
                              <CheckCircle className="mr-2 h-5 w-5" />
                              Encaisser
                            </>
                          )}

                        </Button>

                      </div>

                    </div>

                  </CardContent>

                </Card>
              );
            }
          )}

        </div>

      )}

      {/* ===================================================
          ANIMATIONS
      =================================================== */}

      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(12px);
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