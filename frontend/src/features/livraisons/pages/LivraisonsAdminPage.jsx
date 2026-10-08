import {
  useEffect,
  useState,
} from 'react';

import {
  useLivraisons,
} from '../hooks/useLivraisons';

import {
  apiFetch,
} from '@/api/client';

import {
  useAuth,
} from '@/auth/useAuth';

import {
  listChauffeurs,
} from '@/api/livraisons';

import {
  Button,
} from '@/components/ui/button';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

import {
  Badge,
} from '@/components/ui/badge';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';

import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Filter,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Truck,
  UserRound,
} from 'lucide-react';

function statutConfig(statut) {
  return {
    en_preparation: {
      label: 'En préparation',
      className:
        'border-warning/30 bg-warning/10 text-warning',
    },

    en_route: {
      label: 'En route',
      className:
        'border-primary/30 bg-primary/10 text-primary',
    },

    livree: {
      label: 'Livrée',
      className:
        'border-success/30 bg-success/10 text-success',
    },

    incident: {
      label: 'Incident',
      className:
        'border-destructive/30 bg-destructive/10 text-destructive',
    },
  }[statut] ?? {
    label: statut || 'Inconnu',
    className: '',
  };
}

function afficherDate(date) {
  if (!date) {
    return '-';
  }

  const match = String(date).match(
    /^(\d{2}\/\d{2}\/\d{4})\s+(\d{2}:\d{2})$/
  );

  if (!match) {
    return date;
  }

  return (
    <div className="leading-tight">
      <div className="font-medium">
        {match[1]}
      </div>

      <div className="text-xs text-muted-foreground">
        {match[2]}
      </div>
    </div>
  );
}

export default function LivraisonsAdminPage() {
  const { token } = useAuth();

  const {
    livraisons,
    total,
    page,
    pages,
    limite,
    loading,
    error,
    isProcessing,

    statut,
    date,
    sortOrder,

    changerPage,
    changerStatut,
    changerDate,
    inverserTri,
    reinitialiserFiltres,

    charger,
    createLivraison,
    resoudreIncident,
  } = useLivraisons();

  /*
   * =========================================================
   * PLANIFICATION
   * =========================================================
   */

  const [
    isModalOpen,
    setIsModalOpen,
  ] = useState(false);

  const [
    vehicules,
    setVehicules,
  ] = useState([]);

  const [
    chauffeurs,
    setChauffeurs,
  ] = useState([]);

  const [
    transfertsAttente,
    setTransfertsAttente,
  ] = useState([]);

  const [
    loadingPlanification,
    setLoadingPlanification,
  ] = useState(false);

  const [
    planificationError,
    setPlanificationError,
  ] = useState(null);

  const [
    form,
    setForm,
  ] = useState({
    vehiculeId: '',
    chauffeurId: '',
    transfertIds: [],
  });

  /*
   * =========================================================
   * INCIDENT
   * =========================================================
   */

  const [
    incidentModalOpen,
    setIncidentModalOpen,
  ] = useState(false);

  const [
    selectedLivraison,
    setSelectedLivraison,
  ] = useState(null);

  const [
    resolution,
    setResolution,
  ] = useState('');

  const [
    actionError,
    setActionError,
  ] = useState(null);

  /*
   * =========================================================
   * PLANIFICATION
   * =========================================================
   */

  const chargerDonneesPlanification =
    async () => {
      setLoadingPlanification(true);
      setPlanificationError(null);

      try {
        const [
          vehiculesData,
          chauffeursData,
          transfertsData,
        ] = await Promise.all([
          apiFetch('/api/vehicules', {
            token,
          }),

          listChauffeurs(token),

          /*
           * IMPORTANT :
           * attente=1 conserve ici son ancien
           * contrat : le backend renvoie un tableau.
           */
          apiFetch(
            '/api/transferts?attente=1',
            {
              token,
            }
          ),
        ]);

        setVehicules(
          Array.isArray(
            vehiculesData
          )
            ? vehiculesData
            : []
        );

        setChauffeurs(
          Array.isArray(
            chauffeursData
          )
            ? chauffeursData
            : []
        );

        setTransfertsAttente(
          Array.isArray(
            transfertsData
          )
            ? transfertsData
            : []
        );
      } catch (err) {
        setPlanificationError(
          err?.message ||
            'Impossible de charger les données de planification.'
        );
      } finally {
        setLoadingPlanification(false);
      }
    };

  const ouvrirPlanification =
    async () => {
      setForm({
        vehiculeId: '',
        chauffeurId: '',
        transfertIds: [],
      });

      setPlanificationError(null);
      setIsModalOpen(true);

      await chargerDonneesPlanification();
    };

  const handleToggleTransfert =
    (id) => {
      setForm((prev) => {
        const existe =
          prev.transfertIds.includes(
            id
          );

        return {
          ...prev,

          transfertIds: existe
            ? prev.transfertIds.filter(
                (item) =>
                  item !== id
              )
            : [
                ...prev.transfertIds,
                id,
              ],
        };
      });
    };

  const handleSubmit =
    async () => {
      setActionError(null);

      try {
        await createLivraison(
          form
        );

        setIsModalOpen(false);

        setForm({
          vehiculeId: '',
          chauffeurId: '',
          transfertIds: [],
        });
      } catch (err) {
        setActionError(
          err?.message ||
            'Erreur lors de la planification.'
        );
      }
    };

  /*
   * =========================================================
   * INCIDENT
   * =========================================================
   */

  const ouvrirIncident =
    (livraison) => {
      if (
        livraison.statut !==
        'incident'
      ) {
        return;
      }

      setSelectedLivraison(
        livraison
      );

      setResolution('');
      setActionError(null);
      setIncidentModalOpen(
        true
      );
    };

  const fermerIncident = () => {
    setIncidentModalOpen(
      false
    );

    setSelectedLivraison(
      null
    );

    setResolution('');
    setActionError(null);
  };

  const confirmerResolution =
    async () => {
      if (
        !selectedLivraison ||
        !resolution.trim()
      ) {
        return;
      }

      setActionError(null);

      try {
        await resoudreIncident(
          selectedLivraison.id,
          resolution.trim()
        );

        fermerIncident();
        await charger();
      } catch (err) {
        setActionError(
          err?.message ||
            'Impossible de résoudre l’incident.'
        );
      }
    };

  const configStatut =
    statutConfig(statut);

  /*
   * =========================================================
   * PAGINATION AFFICHAGE
   * =========================================================
   */

  const debut =
    total === 0
      ? 0
      : (page - 1) *
          limite +
        1;

  const fin =
    Math.min(
      page * limite,
      total
    );

  return (
    <div className="w-full space-y-5 sm:space-y-6">

      {/* =====================================================
          HEADER
      ===================================================== */}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
              <Truck className="h-5 w-5 text-primary" />
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                Gestion logistique
              </h1>

              <p className="text-sm text-muted-foreground">
                Planifiez et suivez les tournées.
              </p>
            </div>
          </div>
        </div>

        <div className="flex w-full gap-2 sm:w-auto">

          <Button
            variant="outline"
            onClick={() =>
              charger()
            }
            disabled={loading}
            className="flex-1 gap-2 sm:flex-none"
          >
            <RefreshCw
              className={`h-4 w-4 ${
                loading
                  ? 'animate-spin'
                  : ''
              }`}
            />

            <span className="hidden sm:inline">
              Actualiser
            </span>
          </Button>

          <Button
            onClick={
              ouvrirPlanification
            }
            className="flex-1 gap-2 sm:flex-none"
          >
            <Plus className="h-4 w-4" />

            Planifier
          </Button>

        </div>
      </div>

      {/* =====================================================
          ERREUR
      ===================================================== */}

      {(error ||
        actionError) && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="flex items-center gap-2 p-3 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />

            {actionError ||
              error}
          </CardContent>
        </Card>
      )}

      {/* =====================================================
          FILTRES
      ===================================================== */}

      <Card className="overflow-hidden shadow-sm">
        <CardHeader className="border-b bg-muted/20 pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Filter className="h-4 w-4 text-primary" />

            Filtres
          </CardTitle>
        </CardHeader>

        <CardContent className="p-3 sm:p-4">

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Statut
              </label>

              <select
                value={statut}
                onChange={(e) =>
                  changerStatut(
                    e.target.value
                  )
                }
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">
                  Tous
                </option>

                <option value="en_preparation">
                  En préparation
                </option>

                <option value="en_route">
                  En route
                </option>

                <option value="livree">
                  Livrée
                </option>

                <option value="incident">
                  Incident
                </option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Date de départ
              </label>

              <input
                type="date"
                value={date}
                onChange={(e) =>
                  changerDate(
                    e.target.value
                  )
                }
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Tri
              </label>

              <Button
                type="button"
                variant="outline"
                onClick={
                  inverserTri
                }
                className="h-10 w-full justify-between"
              >
                <span>
                  {sortOrder ===
                  'desc'
                    ? 'Plus récentes'
                    : 'Plus anciennes'}
                </span>

                {sortOrder ===
                'desc' ? (
                  <ArrowDown className="h-4 w-4" />
                ) : (
                  <ArrowUp className="h-4 w-4" />
                )}
              </Button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Actions
              </label>

              <Button
                type="button"
                variant="outline"
                onClick={
                  reinitialiserFiltres
                }
                className="h-10 w-full"
              >
                Réinitialiser
              </Button>
            </div>

          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              {total}{' '}
              tournée
              {total !== 1
                ? 's'
                : ''}
            </span>

            {total > 0 && (
              <span>
                Affichage {debut}–
                {fin}
              </span>
            )}
          </div>

        </CardContent>
      </Card>

      {/* =====================================================
          CONTENU
      ===================================================== */}

      <Card className="overflow-hidden shadow-sm">

        <CardHeader className="border-b bg-muted/10">
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="text-base sm:text-lg">
              Tournées
            </CardTitle>

            <Badge variant="secondary">
              {page} / {pages}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="p-0">

          {loading ? (
            <div className="space-y-3 p-4">
              {[
                1,
                2,
                3,
                4,
              ].map((item) => (
                <div
                  key={item}
                  className="h-24 animate-pulse rounded-xl bg-muted"
                />
              ))}
            </div>
          ) : livraisons.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
                <Truck className="h-7 w-7 text-muted-foreground" />
              </div>

              <p className="font-semibold">
                Aucune tournée
              </p>

              <p className="mt-1 text-sm text-muted-foreground">
                Aucun résultat pour les filtres sélectionnés.
              </p>
            </div>
          ) : (
            <>
              {/* ================================
                  MOBILE
              ================================= */}

              <div className="space-y-3 p-3 md:hidden">

                {livraisons.map(
                  (livraison) => {
                    const config =
                      statutConfig(
                        livraison.statut
                      );

                    return (
                      <div
                        key={
                          livraison.id
                        }
                        className="rounded-2xl border bg-card p-4 shadow-sm transition-all active:scale-[0.99]"
                      >

                        <div className="flex items-start justify-between gap-3">

                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <Truck className="h-4 w-4 text-primary" />

                              <p className="font-bold">
                                {livraison.vehicule ||
                                  '-'}
                              </p>
                            </div>

                            <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                              <UserRound className="h-3.5 w-3.5" />

                              {livraison.chauffeur ||
                                '-'}
                            </div>
                          </div>

                          {livraison.statut ===
                          'incident' ? (
                            <button
                              type="button"
                              onClick={() =>
                                ouvrirIncident(
                                  livraison
                                )
                              }
                            >
                              <Badge
                                variant="outline"
                                className={`${config.className} gap-1`}
                              >
                                <AlertTriangle className="h-3 w-3" />
                                Incident
                              </Badge>
                            </button>
                          ) : (
                            <Badge
                              variant="outline"
                              className={
                                config.className
                              }
                            >
                              {config.label}
                            </Badge>
                          )}

                        </div>

                        <div className="mt-4 space-y-2">

                          <div className="flex items-start gap-2 text-sm">
                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />

                            <div className="space-y-1">
                              {livraison
                                .transferts
                                ?.length ? (
                                livraison.transferts.map(
                                  (
                                    transfert,
                                    index
                                  ) => (
                                    <div
                                      key={
                                        transfert.id ||
                                        index
                                      }
                                      className="text-muted-foreground"
                                    >
                                      <span className="mr-1 font-medium text-foreground">
                                        {index + 1}.
                                      </span>

                                      {
                                        transfert.source
                                      }

                                      <span className="mx-1">
                                        →
                                      </span>

                                      <span className="font-medium text-foreground">
                                        {
                                          transfert.destination
                                        }
                                      </span>
                                      
                                    </div>
                                  )
                                )
                              ) : (
                                <span className="text-muted-foreground">
                                  Aucun arrêt
                                </span>
                              )}
                            </div>

                          </div>

                          <div className="border-t pt-2 text-xs text-muted-foreground">
                            Départ :{' '}
                            {livraison.dateDepart ||
                              '-'}
                          </div>

                        </div>
                      </div>
                    );
                  }
                )}

              </div>

              {/* ================================
                  DESKTOP
              ================================= */}

              <div className="hidden overflow-x-auto md:block">

                <table className="w-full min-w-[700px]">

                  <thead className="bg-muted/20">
                    <tr className="border-b">

                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-muted-foreground">
                        Véhicule
                      </th>

                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-muted-foreground">
                        Chauffeur
                      </th>

                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-muted-foreground">
                        Arrêts
                      </th>

                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-muted-foreground">
                        Départ
                      </th>

                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-muted-foreground">
                        Statut
                      </th>

                    </tr>
                  </thead>

                  <tbody>

                    {livraisons.map(
                      (livraison) => {
                        const config =
                          statutConfig(
                            livraison.statut
                          );

                        return (
                          <tr
                            key={
                              livraison.id
                            }
                            className="border-b last:border-b-0 hover:bg-muted/20"
                          >

                            <td className="px-4 py-4 font-semibold">
                              {livraison.vehicule ||
                                '-'}
                            </td>

                            <td className="px-4 py-4">
                              {livraison.chauffeur ||
                                '-'}
                            </td>

                            <td className="px-4 py-4">
                              <div className="max-w-[300px] space-y-1 text-sm text-muted-foreground">
                                {livraison
                                  .transferts
                                  ?.length ? (
                                  livraison.transferts.map(
                                    (
                                      transfert,
                                      index
                                    ) => (
                                      <div
                                        key={
                                          transfert.id ||
                                          index
                                        }
                                      >
                                        <span className="mr-1 font-medium text-foreground">
                                          {index + 1}.
                                        </span>

                                        {
                                          transfert.source
                                        }

                                        <span className="mx-1">
                                          →
                                        </span>

                                        {
                                          transfert.destination
                                        }
                                      </div>
                                    )
                                  )
                                ) : (
                                  '-'
                                )}
                              </div>
                            </td>

                            <td className="px-4 py-4">
                              {afficherDate(
                                livraison.dateDepart
                              )}
                            </td>

                            <td className="px-4 py-4">
                              {livraison
                                .statut ===
                              'incident' ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    ouvrirIncident(
                                      livraison
                                    )
                                  }
                                >
                                  <Badge
                                    variant="outline"
                                    className={`${config.className} gap-1`}
                                  >
                                    <AlertTriangle className="h-3 w-3" />
                                    Incident
                                  </Badge>
                                </button>
                              ) : (
                                <Badge
                                  variant="outline"
                                  className={
                                    config.className
                                  }
                                >
                                  {
                                    config.label
                                  }
                                </Badge>
                              )}
                            </td>

                          </tr>
                        );
                      }
                    )}

                  </tbody>
                </table>
              </div>

              {/* ================================
                  PAGINATION
              ================================= */}

              {pages > 1 && (
                <div className="flex flex-col gap-3 border-t p-4 sm:flex-row sm:items-center sm:justify-between">

                  <p className="text-sm text-muted-foreground">
                    Page {page} sur {pages}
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
                        page <= 1 ||
                        loading
                      }
                    >
                      <ChevronLeft className="h-4 w-4" />

                      <span className="hidden sm:inline">
                        Précédent
                      </span>
                    </Button>

                    <div className="flex h-9 min-w-10 items-center justify-center rounded-lg border bg-background px-3 text-sm font-semibold">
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
                        page >= pages ||
                        loading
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

      {/* =====================================================
          MODALE PLANIFICATION
      ===================================================== */}

      <Dialog
        open={isModalOpen}
        onOpenChange={
          setIsModalOpen
        }
      >
        <DialogContent className="max-h-[92vh] w-[calc(100%-1.5rem)] overflow-y-auto rounded-2xl sm:max-w-xl">

          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-primary" />
              Planifier une tournée
            </DialogTitle>
          </DialogHeader>

          {planificationError && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              {planificationError}
            </div>
          )}

          {loadingPlanification ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="space-y-5 py-3">

              <div className="grid gap-4 sm:grid-cols-2">

                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Véhicule
                  </label>

                  <select
                    value={
                      form.vehiculeId
                    }
                    onChange={(e) =>
                      setForm(
                        (prev) => ({
                          ...prev,
                          vehiculeId:
                            e.target.value,
                        })
                      )
                    }
                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                  >
                    <option value="">
                      Sélectionner...
                    </option>

                    {vehicules.map(
                      (vehicule) => (
                        <option
                          key={
                            vehicule.id
                          }
                          value={
                            vehicule.id
                          }
                        >
                          {
                            vehicule.immatriculation
                          }
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Chauffeur
                  </label>

                  <select
                    value={
                      form.chauffeurId
                    }
                    onChange={(e) =>
                      setForm(
                        (prev) => ({
                          ...prev,
                          chauffeurId:
                            e.target.value,
                        })
                      )
                    }
                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                  >
                    <option value="">
                      Sélectionner...
                    </option>

                    {chauffeurs.map(
                      (chauffeur) => (
                        <option
                          key={
                            chauffeur.id
                          }
                          value={
                            chauffeur.id
                          }
                        >
                          {
                            chauffeur.nom
                          }{' '}
                          {
                            chauffeur.prenom
                          }
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              <div className="space-y-2">

                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">
                    Transferts à embarquer
                  </label>

                  <Badge variant="secondary">
                    {
                      form
                        .transfertIds
                        .length
                    } sélectionné
                    {form
                      .transfertIds
                      .length > 1
                      ? 's'
                      : ''}
                  </Badge>
                </div>

                <div className="max-h-64 space-y-2 overflow-y-auto rounded-xl border p-2">

                  {transfertsAttente
                    .length ===
                  0 ? (
                    <div className="py-8 text-center">
                      <MapPin className="mx-auto mb-2 h-7 w-7 text-muted-foreground" />

                      <p className="text-sm font-medium">
                        Aucun transfert disponible
                      </p>

                      <p className="mt-1 text-xs text-muted-foreground">
                        Tous les transferts ont déjà été pris en charge.
                      </p>
                    </div>
                  ) : (
                    transfertsAttente.map(
                      (transfert) => {
                        const selected =
                          form.transfertIds.includes(
                            transfert.id
                          );

                        return (
                          <button
                            type="button"
                            key={
                              transfert.id
                            }
                            onClick={() =>
                              handleToggleTransfert(
                                transfert.id
                              )
                            }
                            className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-all ${
                              selected
                                ? 'border-primary bg-primary/5 shadow-sm'
                                : 'border-transparent bg-muted/30 hover:bg-muted'
                            }`}
                          >
                            <div
                              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                                selected
                                  ? 'border-primary bg-primary text-primary-foreground'
                                  : 'border-input bg-background'
                              }`}
                            >
                              {selected && (
                                <CheckCircle className="h-4 w-4" />
                              )}
                            </div>

                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold">
                                {
                                  transfert.magasinSource
                                }

                                <span className="mx-1 text-muted-foreground">
                                  →
                                </span>

                                {
                                  transfert.magasinDestination
                                }
                              </p>

                              <p className="mt-1 text-xs text-muted-foreground">
                                {
                                  transfert.lignes
                                    ?.length ||
                                  0
                                }{' '}
                                produit
                                {(
                                  transfert.lignes
                                    ?.length ||
                                  0
                                ) > 1
                                  ? 's'
                                  : ''}
                              </p>
                            </div>
                          </button>
                        );
                      }
                    )
                  )}

                </div>
              </div>
            </div>
          )}

          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">

            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setIsModalOpen(
                  false
                )
              }
              className="w-full sm:w-auto"
            >
              Annuler
            </Button>

            <Button
              type="button"
              onClick={
                handleSubmit
              }
              disabled={
                loadingPlanification ||
                isProcessing ||
                !form.vehiculeId ||
                !form.chauffeurId ||
                form.transfertIds
                  .length === 0
              }
              className="w-full gap-2 sm:w-auto"
            >
              {isProcessing && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}

              Planifier la tournée
            </Button>

          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* =====================================================
          MODALE INCIDENT
      ===================================================== */}

      <Dialog
        open={
          incidentModalOpen
        }
        onOpenChange={(
          open
        ) => {
          if (!open) {
            fermerIncident();
          }
        }}
      >
        <DialogContent className="max-h-[92vh] w-[calc(100%-1.5rem)] overflow-y-auto rounded-2xl sm:max-w-xl">

          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Incident de livraison
            </DialogTitle>
          </DialogHeader>

          {selectedLivraison && (
            <div className="space-y-5 py-3">

              <div className="grid gap-3 sm:grid-cols-3">

                <div className="rounded-xl bg-muted/60 p-3">
                  <p className="text-xs text-muted-foreground">
                    Véhicule
                  </p>

                  <p className="mt-1 font-semibold">
                    {
                      selectedLivraison.vehicule
                    }
                  </p>
                </div>

                <div className="rounded-xl bg-muted/60 p-3">
                  <p className="text-xs text-muted-foreground">
                    Chauffeur
                  </p>

                  <p className="mt-1 font-semibold">
                    {
                      selectedLivraison.chauffeur
                    }
                  </p>
                </div>

                <div className="rounded-xl bg-muted/60 p-3">
                  <p className="text-xs text-muted-foreground">
                    Départ
                  </p>

                  <p className="mt-1 font-semibold">
                    {
                      selectedLivraison.dateDepart ||
                      '-'
                    }
                  </p>
                </div>

              </div>

              <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-4">

                <div className="space-y-4">

                  <div>
                    <p className="text-xs text-muted-foreground">
                      Type d'incident
                    </p>

                    <p className="mt-1 font-semibold text-destructive">
                      {
                        selectedLivraison
                          .incident
                          ?.type ||
                        '-'
                      }
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">
                      Description
                    </p>

                    <p className="mt-1 whitespace-pre-wrap break-words text-sm">
                      {
                        selectedLivraison
                          .incident
                          ?.description ||
                        '-'
                      }
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">
                      Signalé le
                    </p>

                    <p className="mt-1 text-sm">
                      {
                        selectedLivraison
                          .incident
                          ?.date ||
                        '-'
                      }
                    </p>
                  </div>

                </div>
              </div>

              <div className="space-y-2">

                <label className="text-sm font-medium">
                  Résolution
                </label>

                <textarea
                  value={
                    resolution
                  }
                  onChange={(e) =>
                    setResolution(
                      e.target.value
                    )
                  }
                  rows={6}
                  placeholder="Décrivez la résolution et les instructions transmises au chauffeur..."
                  className="w-full resize-none rounded-xl border border-input bg-background px-3 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20"
                />

                <p className="text-xs text-muted-foreground">
                  La tournée repassera automatiquement en
                  <strong className="ml-1">
                    En route
                  </strong>.
                </p>
              </div>

            </div>
          )}

          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">

            <Button
              type="button"
              variant="outline"
              onClick={
                fermerIncident
              }
              className="w-full sm:w-auto"
            >
              Fermer
            </Button>

            {selectedLivraison?.statut ===
              'incident' && (
              <Button
                type="button"
                onClick={
                  confirmerResolution
                }
                disabled={
                  isProcessing ||
                  !resolution.trim()
                }
                className="w-full gap-2 sm:w-auto"
              >
                {isProcessing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle className="h-4 w-4" />
                )}

                Résoudre et reprendre
              </Button>
            )}

          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}