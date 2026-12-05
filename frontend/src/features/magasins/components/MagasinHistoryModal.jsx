import { useEffect, useState } from 'react';

import { magasinsApi } from '@/api/magasins';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

import {
  AlertCircle,
  History,
  Loader2,
  X,
} from 'lucide-react';

const ROLE_LABELS = {
  ROLE_ADMIN: 'Administrateur',
  ROLE_GERANT: 'Gérant',
  ROLE_CAISSIER: 'Caissier',
  ROLE_VENDEUR: 'Vendeur',
  ROLE_CHAUFFEUR: 'Chauffeur',
  ROLE_COMPTABLE: 'Comptable',
};

function formatDate(value) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function MagasinHistoryModal({
  open,
  onOpenChange,
  magasin,
  token,
}) {
  const [historique, setHistorique] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open || !magasin?.id) return;

    let cancelled = false;

    async function charger() {
      setLoading(true);
      setError(null);
      setHistorique([]);

      try {
        const data = await magasinsApi.historiqueUtilisateurs(
          magasin.id,
          token
        );

        if (!cancelled) {
          setHistorique(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err?.message ||
              'Impossible de charger l’historique du magasin.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    charger();

    return () => {
      cancelled = true;
    };
  }, [open, magasin?.id, token]);

  if (!open || !magasin) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="magasin-history-title"
    >
      <Card className="flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl shadow-2xl">

        <CardHeader className="shrink-0 border-b p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <History className="h-5 w-5" />
              </div>

              <div className="min-w-0">
                <CardTitle
                  id="magasin-history-title"
                  className="text-base sm:text-lg"
                >
                  Historique du personnel
                </CardTitle>

                <p className="mt-1 truncate text-sm text-muted-foreground">
                  {magasin.nom}
                </p>
              </div>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onOpenChange(false)}
              aria-label="Fermer"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">

          {loading && (
            <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm">Chargement de l'historique...</p>
            </div>
          )}

          {!loading && error && (
            <div className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {!loading && !error && historique.length === 0 && (
            <div className="flex min-h-[220px] flex-col items-center justify-center text-center">
              <History className="mb-3 h-9 w-9 text-muted-foreground" />
              <p className="font-semibold">
                Aucun historique disponible
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Aucune affectation n'a été enregistrée pour ce magasin.
              </p>
            </div>
          )}

          {!loading && !error && historique.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold">
                  Personnel ayant travaillé ici
                </p>
                <Badge variant="secondary">
                  {historique.length} période(s)
                </Badge>
              </div>

              {historique.map((ligne) => {
                const utilisateur = ligne.utilisateur ?? {};
                const auteur = ligne.modifiePar
                  ? `${ligne.modifiePar.prenom ?? ''} ${ligne.modifiePar.nom ?? ''}`.trim()
                  : null;

                return (
                  <div
                    key={ligne.id}
                    className="rounded-xl border bg-card p-4"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <p className="break-words font-semibold">
                          {utilisateur.prenom} {utilisateur.nom}
                        </p>

                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {(ligne.roles ?? []).map((role) => (
                            <Badge key={role} variant="outline">
                              {ROLE_LABELS[role] ?? role}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      <Badge
                        variant="outline"
                        className={
                          !ligne.dateFin
                            ? 'border-success/30 bg-success/10 text-success'
                            : 'bg-muted text-muted-foreground'
                        }
                      >
                        {ligne.dateFin ? 'Période terminée' : 'Affectation actuelle'}
                      </Badge>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg bg-muted/40 p-3 sm:grid-cols-2">
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Début
                        </p>
                        <p className="mt-1 text-sm font-medium">
                          {formatDate(ligne.dateDebut)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-muted-foreground">
                          Fin
                        </p>
                        <p className="mt-1 text-sm font-medium">
                          {ligne.dateFin
                            ? formatDate(ligne.dateFin)
                            : 'En cours'}
                        </p>
                      </div>
                    </div>

                    {(auteur || ligne.motif) && (
                      <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                        {auteur && (
                          <p>
                            Modifié par :{' '}
                            <span className="font-medium text-foreground">
                              {auteur}
                            </span>
                          </p>
                        )}

                        {ligne.motif && <p>Motif : {ligne.motif}</p>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}