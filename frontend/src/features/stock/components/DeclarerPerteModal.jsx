import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Snowflake,
  CalendarX2,
  Truck,
  PackageX,
} from 'lucide-react';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { stockApi } from '@/api/stock';
import { useAuth } from '@/auth/useAuth';

const CAUSES = [
  {
    value: 'perime',
    label: 'Produit périmé',
    icon: CalendarX2,
  },
  {
    value: 'rupture_chaine_froid',
    label: 'Rupture de la chaîne du froid',
    icon: Snowflake,
  },
  {
    value: 'incident_transport',
    label: 'Incident de transport',
    icon: Truck,
  },
  {
    value: 'defectueux',
    label: 'Produit défectueux',
    icon: PackageX,
  },
  {
    value: 'autre',
    label: 'Autre',
    icon: AlertTriangle,
  },
];

function formatNumber(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return '0';
  }

  return number.toLocaleString('fr-FR', {
    maximumFractionDigits: 3,
  });
}

export function DeclarerPerteModal({
  open,
  onOpenChange,
  stock,
  onDeclare,
}) {
  const { token } = useAuth();

  const [quantite, setQuantite] = useState('');
  const [cause, setCause] = useState('');
  const [commentaire, setCommentaire] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const stockDisponible = Number(
    stock?.quantiteDisponible ?? 0
  );

  const quantiteNumber = Number(quantite);

  const quantiteValide =
    Number.isFinite(quantiteNumber) &&
    quantiteNumber > 0 &&
    quantiteNumber <= stockDisponible;

  const stockApresPerte = useMemo(() => {
    if (!quantiteValide) {
      return stockDisponible;
    }

    return Math.max(
      0,
      stockDisponible - quantiteNumber
    );
  }, [
    stockDisponible,
    quantiteNumber,
    quantiteValide,
  ]);

  useEffect(() => {
    if (!open) {
      setQuantite('');
      setCause('');
      setCommentaire('');
      setError(null);
      setSuccess(null);
      setSubmitting(false);
    }
  }, [open]);

  function handleQuantiteChange(event) {
    const value = event.target.value;

    if (value === '') {
      setQuantite('');
      setError(null);
      return;
    }

    /*
     * Autorise uniquement les nombres décimaux.
     */
    if (!/^\d*([.,]\d{0,3})?$/.test(value)) {
      return;
    }

    const normalized = value.replace(',', '.');

    setQuantite(normalized);

    const numericValue = Number(normalized);

    if (numericValue > stockDisponible) {
      setError(
        `La quantité ne peut pas dépasser le stock disponible (${formatNumber(stockDisponible)}).`
      );
    } else {
      setError(null);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError(null);
    setSuccess(null);

    if (!stock) {
      setError('Aucun stock sélectionné.');
      return;
    }

    if (!quantiteValide) {
      setError(
        `Saisissez une quantité comprise entre 0 et ${formatNumber(stockDisponible)}.`
      );
      return;
    }

    if (!cause) {
      setError('Veuillez sélectionner une cause de perte.');
      return;
    }

    setSubmitting(true);

    try {
      await stockApi.declarerPerte(
        {
          magasinId: stock.magasinId,
          produitId: stock.produitId,
          quantite: String(quantiteNumber),
          cause,
          commentaire:
            commentaire.trim() || null,
        },
        token
      );

      setSuccess(
        'La perte a été enregistrée et le stock a été mis à jour.'
      );

      await onDeclare?.();

      setTimeout(() => {
        onOpenChange(false);
      }, 700);
    } catch (err) {
      setError(
        err?.message ||
          'Impossible d’enregistrer la perte.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  const CauseIcon =
    CAUSES.find((item) => item.value === cause)?.icon ??
    AlertTriangle;

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!submitting) {
          onOpenChange(value);
        }
      }}
    >
      <DialogContent className="w-[calc(100%-1.5rem)] max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertTriangle className="h-5 w-5" />
            </span>

            Déclarer une perte
          </DialogTitle>

          <DialogDescription>
            Cette opération retirera immédiatement la
            quantité déclarée du stock.
          </DialogDescription>
        </DialogHeader>

        {stock && (
          <div className="rounded-xl border bg-muted/30 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold truncate">
                  {stock.produitNom}
                </p>

                <p className="text-sm text-muted-foreground">
                  {stock.magasinNom || 'Magasin'}
                </p>
              </div>

              <div className="text-right shrink-0">
                <p className="text-xs text-muted-foreground">
                  Stock actuel
                </p>

                <p className="text-lg font-bold tabular-nums">
                  {formatNumber(stockDisponible)}
                  <span className="ml-1 text-sm font-normal text-muted-foreground">
                    {stock.unite}
                  </span>
                </p>
              </div>
            </div>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="space-y-5"
        >
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2 rounded-lg border border-success/20 bg-success/10 p-3 text-sm text-success">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <div className="space-y-2">
            <label
              htmlFor="quantite-perte"
              className="text-sm font-medium"
            >
              Quantité perdue
            </label>

            <Input
              id="quantite-perte"
              type="text"
              inputMode="decimal"
              placeholder="Ex. 2"
              value={quantite}
              onChange={handleQuantiteChange}
              disabled={submitting}
              autoFocus
            />

            <p className="text-xs text-muted-foreground">
              Maximum autorisé :{' '}
              <strong>
                {formatNumber(stockDisponible)}{' '}
                {stock?.unite}
              </strong>
            </p>
          </div>

          {quantiteValide && (
            <div className="rounded-lg border bg-muted/20 p-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  Stock après déclaration
                </span>

                <span className="font-bold tabular-nums">
                  {formatNumber(stockApresPerte)}{' '}
                  {stock?.unite}
                </span>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label
              htmlFor="cause-perte"
              className="text-sm font-medium"
            >
              Cause de la perte
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CAUSES.map((item) => {
                const Icon = item.icon;
                const active = cause === item.value;

                return (
                  <button
                    key={item.value}
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setCause(item.value);
                      setError(null);
                    }}
                    className={`
                      flex items-center gap-2 rounded-lg border p-3
                      text-left text-sm transition-all
                      hover:bg-muted
                      ${
                        active
                          ? 'border-primary bg-primary/5 ring-1 ring-primary'
                          : 'border-border'
                      }
                    `}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {cause && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <CauseIcon className="h-3.5 w-3.5" />
                Cause sélectionnée
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="commentaire-perte"
              className="text-sm font-medium"
            >
              Commentaire
              <span className="ml-1 font-normal text-muted-foreground">
                (optionnel)
              </span>
            </label>

            <textarea
              id="commentaire-perte"
              value={commentaire}
              onChange={(event) =>
                setCommentaire(event.target.value)
              }
              disabled={submitting}
              maxLength={500}
              rows={3}
              placeholder="Précisez les circonstances de la perte..."
              className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            />

            <p className="text-right text-xs text-muted-foreground">
              {commentaire.length}/500
            </p>
          </div>

          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Annuler
            </Button>

            <Button
              type="submit"
              variant="destructive"
              disabled={
                submitting ||
                !quantiteValide ||
                !cause
              }
              className="min-w-[170px]"
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Enregistrement...
                </>
              ) : (
                <>
                  <AlertTriangle className="mr-2 h-4 w-4" />
                  Confirmer la perte
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}