import {
  useState,
} from 'react';

import {
  useLivraisons,
} from '../hooks/useLivraisons';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

import {
  Button,
} from '@/components/ui/button';

import {
  Badge,
} from '@/components/ui/badge';

import {
  Input,
} from '@/components/ui/input';

import {
  Truck,
  Play,
  CheckCircle,
  AlertTriangle,
  MapPin,
  Loader2,
  RefreshCw,
  Filter,
  ArrowUpDown,
  CalendarDays,
  AlertCircle,
} from 'lucide-react';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';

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

export default function ChauffeurPage() {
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
    startDate,
    endDate,
    sortOrder,

    changerPage,
    changerStatut,
    changerStartDate,
    changerEndDate,
    inverserTri,
    reinitialiserFiltres,

    charger,
    updateStatut,
    signalerIncident,
  } = useLivraisons();

  const [
    incidentOpen,
    setIncidentOpen,
  ] = useState(false);

  const [
    livraisonIncident,
    setLivraisonIncident,
  ] = useState(null);

  const [
    incidentType,
    setIncidentType,
  ] = useState('');

  const [
    incidentDescription,
    setIncidentDescription,
  ] = useState('');

  const ouvrirIncident =
    (livraison) => {
      setLivraisonIncident(
        livraison
      );

      setIncidentType('');
      setIncidentDescription('');
      setIncidentOpen(true);
    };

  const fermerIncident =
    () => {
      setIncidentOpen(false);
      setLivraisonIncident(null);
      setIncidentType('');
      setIncidentDescription('');
    };

  const confirmerIncident =
    async () => {
      if (
        !livraisonIncident ||
        !incidentType ||
        !incidentDescription.trim()
      ) {
        return;
      }

      try {
        await signalerIncident(
          livraisonIncident.id,
          incidentType,
          incidentDescription.trim()
        );

        fermerIncident();
      } catch (err) {
        console.error(
          'Erreur signalement incident :',
          err
        );
      }
    };

  return (
    <div className="w-full space-y-5 pb-6">

      {/* =====================================================
          HEADER
      ===================================================== */}

      <div className="rounded-2xl border bg-card p-4 sm:p-5 shadow-sm">

        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">

          <div className="min-w-0">

            <div className="flex items-center gap-3">

              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                <Truck className="h-5 w-5 text-primary" />
              </div>

              <div>
                <h1 className="text-xl font-bold sm:text-2xl">
                  Mes tournées
                </h1>

                <p className="text-sm text-muted-foreground">
                  Suivez vos livraisons et consultez votre historique par période.
                </p>
              </div>

            </div>

          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={charger}
            disabled={
              loading ||
              isProcessing
            }
            className="w-full sm:w-auto gap-2"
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

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

      </div>

      {/* =====================================================
          FILTRES
      ===================================================== */}

      <Card className="rounded-2xl shadow-sm">

        <CardHeader className="border-b px-4 py-4 sm:px-6">

          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <Filter className="h-5 w-5 text-primary" />
            Filtrer mes tournées
          </CardTitle>

        </CardHeader>

        <CardContent className="p-4 sm:p-6">

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

            {/* STATUT */}

            <div className="space-y-2">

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
                className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
              >

                <option value="">
                  Tous les statuts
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

            {/* DATE DEBUT */}

            <div className="space-y-2">

              <label className="text-xs font-medium text-muted-foreground">
                Du
              </label>

              <div className="relative">

                <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) =>
                    changerStartDate(
                      e.target.value
                    )
                  }
                  className="h-10 rounded-xl pl-9"
                />

              </div>

            </div>

            {/* DATE FIN */}

            <div className="space-y-2">

              <label className="text-xs font-medium text-muted-foreground">
                Au
              </label>

              <div className="relative">

                <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) =>
                    changerEndDate(
                      e.target.value
                    )
                  }
                  className="h-10 rounded-xl pl-9"
                />

              </div>

            </div>

            {/* TRI */}

            <div className="space-y-2">

              <label className="text-xs font-medium text-muted-foreground">
                Tri
              </label>

              <Button
                type="button"
                variant="outline"
                onClick={
                  inverserTri
                }
                className="h-10 w-full justify-between rounded-xl"
              >
                <span>
                  {sortOrder ===
                  'desc'
                    ? 'Plus récentes'
                    : 'Plus anciennes'}
                </span>

                <ArrowUpDown className="h-4 w-4" />
              </Button>

            </div>

          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

            <p className="text-xs text-muted-foreground">
              {total}{' '}
              tournée
              {total > 1
                ? 's'
                : ''}{' '}
              correspondant
              {total > 1
                ? 'es'
                : ''}
            </p>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={
                reinitialiserFiltres
              }
              className="w-full sm:w-auto"
            >
              Réinitialiser les filtres
            </Button>

          </div>

        </CardContent>

      </Card>

      {/* =====================================================
          LISTE
      ===================================================== */}

      {loading ? (

        <div className="space-y-4">

          {[1, 2, 3].map(
            (item) => (
              <div
                key={item}
                className="h-56 animate-pulse rounded-2xl bg-muted"
              />
            )
          )}

        </div>

      ) : livraisons.length === 0 ? (

        <Card className="rounded-2xl shadow-sm">

          <CardContent className="flex flex-col items-center justify-center p-10 sm:p-12 text-center">

            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
              <Truck className="h-8 w-8 text-muted-foreground" />
            </div>

            <h2 className="font-semibold">
              Aucune tournée trouvée
            </h2>

            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              Aucune livraison ne correspond aux filtres sélectionnés.
            </p>

          </CardContent>

        </Card>

      ) : (

        <div className="space-y-4">

          {livraisons.map(
            (livraison) => {

              const config =
                statutConfig(
                  livraison.statut
                );

              return (
                <Card
                  key={livraison.id}
                  className="overflow-hidden rounded-2xl border shadow-sm transition-all hover:shadow-md"
                >

                  <CardHeader className="border-b bg-muted/10 px-4 py-4 sm:px-6">

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

                      <CardTitle className="flex items-center gap-2 text-lg">
                        <Truck className="h-5 w-5 text-primary" />
                        <span className="break-words">
                          {livraison.vehicule}
                        </span>
                      </CardTitle>

                      <Badge
                        variant="outline"
                        className={`${config.className} w-fit`}
                      >
                        {config.label}
                      </Badge>

                    </div>

                  </CardHeader>

                  <CardContent className="space-y-4 p-4 sm:p-6">

                    {/* INCIDENT */}

                    {livraison.statut ===
                      'incident' && (
                      <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-4">

                        <div className="flex items-center gap-2 font-semibold text-destructive">
                          <AlertTriangle className="h-5 w-5" />
                          Incident en cours
                        </div>

                        <div className="mt-3 space-y-2 text-sm">

                          {livraison.incident?.type && (
                            <p>
                              <strong>
                                Type :
                              </strong>{' '}
                              {
                                livraison.incident.type
                              }
                            </p>
                          )}

                          {livraison.incident?.description && (
                            <p className="whitespace-pre-wrap break-words">
                              <strong>
                                Description :
                              </strong>{' '}
                              {
                                livraison.incident.description
                              }
                            </p>
                          )}

                          {livraison.incident?.date && (
                            <p className="text-xs text-muted-foreground">
                              Signalé le{' '}
                              {
                                livraison.incident.date
                              }
                            </p>
                          )}

                        </div>

                        <p className="mt-3 text-sm font-medium text-destructive">
                          En attente de résolution par le gestionnaire.
                        </p>

                      </div>
                    )}

                    {/* ITINERAIRE */}

                    <div className="space-y-2">

                      <div className="flex items-center gap-2 text-sm font-semibold">
                        <MapPin className="h-4 w-4 text-primary" />
                        Itinéraire
                      </div>

                      <div className="space-y-2">

                        {(livraison.transferts ?? []).map(
                          (
                            transfert,
                            index
                          ) => (
                            <div
                              key={
                                transfert.id ||
                                index
                              }
                              className="rounded-xl border bg-muted/40 p-3 text-sm"
                            >

                              <span className="mr-1 font-bold text-primary">
                                {index + 1}.
                              </span>

                              <span className="font-semibold">
                                {
                                  transfert.source
                                }
                              </span>

                              <span className="mx-1 text-muted-foreground">
                                →
                              </span>

                              <span className="font-semibold">
                                {
                                  transfert.destination
                                }
                              </span>

                            </div>
                          )
                        )}

                      </div>

                    </div>

                    {/* DATE */}

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

                      {livraison.dateDepart && (
                        <div className="rounded-xl bg-muted/40 p-3 text-sm">

                          <span className="text-muted-foreground">
                            Départ
                          </span>

                          <div className="mt-1 font-semibold">
                            {
                              livraison.dateDepart
                            }
                          </div>

                        </div>
                      )}

                      {livraison.dateArrivee && (
                        <div className="rounded-xl bg-muted/40 p-3 text-sm">

                          <span className="text-muted-foreground">
                            Arrivée
                          </span>

                          <div className="mt-1 font-semibold">
                            {
                              livraison.dateArrivee
                            }
                          </div>

                        </div>
                      )}

                    </div>

                    {/* ACTIONS */}

                    <div className="space-y-2 pt-1">

                      {livraison.statut ===
                        'en_preparation' && (
                        <Button
                          type="button"
                          size="lg"
                          className="h-14 w-full text-lg font-bold"
                          disabled={
                            isProcessing
                          }
                          onClick={() =>
                            updateStatut(
                              livraison.id,
                              'en_route'
                            )
                          }
                        >
                          {isProcessing ? (
                            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                          ) : (
                            <Play className="mr-2 h-5 w-5" />
                          )}

                          Démarrer la tournée
                        </Button>
                      )}

                      {livraison.statut ===
                        'en_route' && (
                        <>
                          <Button
                            type="button"
                            size="lg"
                            className="h-14 w-full bg-success text-lg font-bold text-success-foreground hover:bg-success/90"
                            disabled={
                              isProcessing
                            }
                            onClick={() =>
                              updateStatut(
                                livraison.id,
                                'livree'
                              )
                            }
                          >
                            <CheckCircle className="mr-2 h-5 w-5" />
                            Terminer la tournée
                          </Button>

                          <Button
                            type="button"
                            size="lg"
                            variant="destructive"
                            className="h-12 w-full"
                            disabled={
                              isProcessing
                            }
                            onClick={() =>
                              ouvrirIncident(
                                livraison
                              )
                            }
                          >
                            <AlertTriangle className="mr-2 h-5 w-5" />
                            Signaler un incident
                          </Button>
                        </>
                      )}

                      {livraison.statut ===
                        'livree' && (
                        <div className="flex items-center justify-center gap-2 rounded-xl bg-success/10 py-4 font-semibold text-success">
                          <CheckCircle className="h-5 w-5" />
                          Tournée terminée
                        </div>
                      )}

                      {livraison.statut ===
                        'incident' && (
                        <div className="flex items-center justify-center gap-2 rounded-xl bg-destructive/5 py-4 font-medium text-destructive">
                          <AlertTriangle className="h-5 w-5" />
                          Incident signalé
                        </div>
                      )}

                    </div>

                  </CardContent>

                </Card>
              );
            }
          )}

        </div>
      )}

      {/* =====================================================
          PAGINATION
      ===================================================== */}

      {pages > 1 && (

        <div className="flex flex-col gap-3 rounded-2xl border bg-card p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">

          <span className="text-sm text-muted-foreground">
            Affichage de{' '}
            {Math.min(
              (page - 1) *
                limite +
                1,
              total
            )}
            {' '}à{' '}
            {Math.min(
              page * limite,
              total
            )}
            {' '}sur{' '}
            {total}
          </span>

          <div className="flex items-center justify-between gap-2 sm:justify-end">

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
              ←
              <span className="ml-1 hidden sm:inline">
                Précédent
              </span>
            </Button>

            <span className="min-w-[90px] text-center text-sm font-medium text-muted-foreground">
              Page {page} / {pages}
            </span>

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
              <span className="mr-1 hidden sm:inline">
                Suivant
              </span>
              →
            </Button>

          </div>

        </div>
      )}

      {/* =====================================================
          MODALE INCIDENT
      ===================================================== */}

      <Dialog
        open={incidentOpen}
        onOpenChange={(open) => {
          if (!open) {
            fermerIncident();
          }
        }}
      >

        <DialogContent className="w-[calc(100%-1.5rem)] rounded-2xl sm:max-w-lg">

          <DialogHeader>

            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Signaler un incident
            </DialogTitle>

          </DialogHeader>

          <div className="space-y-5 py-3">

            <div className="rounded-xl bg-warning/10 p-3 text-sm">
              La tournée passera temporairement en
              <strong className="mx-1">
                incident
              </strong>
              jusqu'à résolution par le gestionnaire.
            </div>

            <div className="space-y-2">

              <label className="text-sm font-medium">
                Type d'incident
              </label>

              <select
                value={
                  incidentType
                }
                onChange={(e) =>
                  setIncidentType(
                    e.target.value
                  )
                }
                className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
              >

                <option value="">
                  Sélectionner...
                </option>

                <option value="Panne véhicule">
                  Panne véhicule
                </option>

                <option value="Accident">
                  Accident
                </option>

                <option value="Problème carburant">
                  Problème carburant
                </option>

                <option value="Route bloquée">
                  Route bloquée
                </option>

                <option value="Problème livraison">
                  Problème livraison
                </option>

                <option value="Problème client">
                  Problème client
                </option>

                <option value="Autre">
                  Autre
                </option>

              </select>

            </div>

            <div className="space-y-2">

              <label className="text-sm font-medium">
                Description
              </label>

              <textarea
                value={
                  incidentDescription
                }
                onChange={(e) =>
                  setIncidentDescription(
                    e.target.value
                  )
                }
                placeholder="Décrivez précisément ce qui s'est passé..."
                rows={6}
                className="w-full resize-none rounded-xl border border-input bg-background px-3 py-3 text-sm outline-none focus:ring-2 focus:ring-primary/20"
              />

            </div>

          </div>

          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">

            <Button
              type="button"
              variant="outline"
              onClick={
                fermerIncident
              }
              disabled={
                isProcessing
              }
              className="w-full sm:w-auto"
            >
              Annuler
            </Button>

            <Button
              type="button"
              variant="destructive"
              onClick={
                confirmerIncident
              }
              disabled={
                isProcessing ||
                !incidentType ||
                !incidentDescription.trim()
              }
              className="w-full sm:w-auto"
            >
              {isProcessing && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}

              Confirmer l'incident
            </Button>

          </DialogFooter>

        </DialogContent>

      </Dialog>

    </div>
  );
}