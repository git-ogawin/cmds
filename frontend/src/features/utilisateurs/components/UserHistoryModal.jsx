import { useEffect, useState } from 'react';

import { utilisateursApi } from '@/api/utilisateurs';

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
} from 'lucide-react';

const ROLE_LABELS = {
  ROLE_ADMIN: 'Administrateur',
  ROLE_GERANT: 'Gérant',
  ROLE_CAISSIER: 'Caissier',
  ROLE_VENDEUR: 'Vendeur',
  ROLE_CHAUFFEUR: 'Chauffeur',
  ROLE_COMPTABLE: 'Comptable',
};

function getRoleLabel(role) {
  return ROLE_LABELS[role] ?? role;
}

function getRoleClass(role) {
  switch (role) {
    case 'ROLE_ADMIN':
      return 'border-destructive/30 bg-destructive/10 text-destructive';

    case 'ROLE_GERANT':
      return 'border-primary/30 bg-primary/10 text-primary';

    case 'ROLE_CAISSIER':
      return 'border-success/30 bg-success/10 text-success';

    case 'ROLE_CHAUFFEUR':
      return 'border-warning/30 bg-warning/10 text-warning';

    default:
      return 'border-border bg-muted text-muted-foreground';
  }
}

function formatDate(value) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function UserHistoryModal({
  open,
  onOpenChange,
  user,
  token,
}) {
  const [historique, setHistorique] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open || !user?.id) return;

    let ignore = false;

    async function chargerHistorique() {
      setLoading(true);
      setError(null);
      setHistorique([]);

      try {
        const data = await utilisateursApi.historique(
          user.id,
          token
        );

        if (!ignore) {
          setHistorique(
            Array.isArray(data) ? data : []
          );
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err?.message ||
              'Impossible de charger l’historique.'
          );
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    chargerHistorique();

    return () => {
      ignore = true;
    };
  }, [open, user?.id, token]);

  if (!open || !user) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-6">

      <Card className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl shadow-2xl">

        {/* EN-TÊTE */}
        <CardHeader className="shrink-0 border-b p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">

            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <History className="h-5 w-5" />
              </div>

              <div className="min-w-0">
                <CardTitle className="text-base sm:text-lg">
                  Historique des affectations
                </CardTitle>

                <p className="mt-1 truncate text-sm text-muted-foreground">
                  {user.prenom} {user.nom}
                </p>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Fermer
            </Button>

          </div>
        </CardHeader>

        {/* CONTENU */}
        <CardContent className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">

          {/* CHARGEMENT */}
          {loading && (
            <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm">
                Chargement de l’historique...
              </p>
            </div>
          )}

          {/* ERREUR */}
          {!loading && error && (
            <div className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {/* AUCUN HISTORIQUE */}
          {!loading && !error && historique.length === 0 && (
            <div className="flex min-h-[220px] flex-col items-center justify-center text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
                <History className="h-7 w-7 text-muted-foreground" />
              </div>

              <h3 className="font-semibold">
                Aucun historique disponible
              </h3>

              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Aucune période d’affectation n’a été enregistrée pour cet utilisateur.
              </p>
            </div>
          )}

          {/* LISTE DES AFFECTATIONS */}
          {!loading && !error && historique.length > 0 && (
            <div className="space-y-3">

              <p className="text-xs text-muted-foreground">
                {historique.length} période(s) enregistrée(s)
              </p>

              {historique.map((ligne) => {
                const estActuelle = !ligne.dateFin;

                const nomMagasin =
                  ligne.magasin?.nom ??
                  ligne.magasinNom ??
                  'Aucun magasin';

                const auteur = ligne.modifiePar
                  ? `${ligne.modifiePar.prenom ?? ''} ${ligne.modifiePar.nom ?? ''}`.trim()
                  : null;

                return (
                  <div
                    key={ligne.id}
                    className="rounded-xl border bg-card p-4"
                  >

                    {/* STATUT ET PÉRIODE */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge
                        variant="outline"
                        className={
                          estActuelle
                            ? 'border-success/30 bg-success/10 text-success'
                            : 'border-border bg-muted text-muted-foreground'
                        }
                      >
                        {estActuelle ? 'Affectation actuelle' : 'Affectation terminée'}
                      </Badge>

                      <span className="text-xs text-muted-foreground">
                        {formatDate(ligne.dateDebut)}
                      </span>
                    </div>

                    {/* MAGASIN */}
                    <div className="mt-3">
                      <p className="text-xs text-muted-foreground">
                        Magasin
                      </p>

                      <p className="mt-1 text-sm font-semibold">
                        {nomMagasin}
                      </p>
                    </div>

                    {/* RÔLES */}
                    <div className="mt-3">
                      <p className="mb-2 text-xs text-muted-foreground">
                        Rôle(s)
                      </p>

                      <div className="flex flex-wrap gap-1.5">
                        {(Array.isArray(ligne.roles) ? ligne.roles : []).map(
                          (role) => (
                            <Badge
                              key={role}
                              variant="outline"
                              className={getRoleClass(role)}
                            >
                              {getRoleLabel(role)}
                            </Badge>
                          )
                        )}
                      </div>
                    </div>

                    {/* DATES */}
                    <div className="mt-3 grid grid-cols-1 gap-3 rounded-lg bg-muted/40 p-3 sm:grid-cols-2">
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Date de début
                        </p>

                        <p className="mt-1 text-sm font-medium">
                          {formatDate(ligne.dateDebut)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-muted-foreground">
                          Date de fin
                        </p>

                        <p className="mt-1 text-sm font-medium">
                          {ligne.dateFin
                            ? formatDate(ligne.dateFin)
                            : 'En cours'}
                        </p>
                      </div>
                    </div>

                    {/* AUTEUR ET MOTIF */}
                    {(auteur || ligne.motif) && (
                      <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                        {auteur && (
                          <p>
                            Modification effectuée par :{' '}
                            <span className="font-medium text-foreground">
                              {auteur}
                            </span>
                          </p>
                        )}

                        {ligne.motif && (
                          <p>
                            Motif : {ligne.motif}
                          </p>
                        )}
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