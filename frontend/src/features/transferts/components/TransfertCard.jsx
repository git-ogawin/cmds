import {
  ArrowDownToLine,
  ArrowUpFromLine,
  CheckCircle,
  Truck,
  XCircle,
  Package,
} from 'lucide-react';

import { ActionMenu } from '@/components/shared/ActionMenu';
import { Badge } from '@/components/ui/badge';

function badgeVariantPourStatut(statut) {
  if (statut === 'livre') return 'success';
  if (statut === 'annule') return 'destructive';
  return 'secondary';
}

function statutLabel(statut) {
  const labels = {
    en_preparation: 'En préparation',
    en_route: 'En route',
    livre: 'Livré',
    annule: 'Annulé',
  };
  return labels[statut] || statut;
}

export function TransfertCard({
  transfert,
  magasinReferenceId,
  onOuvrir,
  onConfirmer,
  onAnnuler,
}) {
  const estArrivage =
    Boolean(magasinReferenceId) &&
    transfert.magasinDestinationId === magasinReferenceId;

  const IconDirection = estArrivage ? ArrowDownToLine : ArrowUpFromLine;
  const titreDirection = estArrivage ? 'Arrivage' : 'Transfert';

  const actions = [];

  if (transfert.peutConfirmer) {
    actions.push({
      label: 'Confirmer réception',
      icon: CheckCircle,
      onClick: () => onConfirmer(transfert.id),
    });
  }

  if (transfert.peutAnnuler) {
    actions.push({
      label: 'Annuler',
      icon: XCircle,
      destructive: true,
      onClick: () => onAnnuler(transfert.id),
    });
  }

  const lignes = Array.isArray(transfert.lignes) ? transfert.lignes : [];

  const ouvrir = () => {
    onOuvrir(transfert);
  };

  const gererClavier = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      ouvrir();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={ouvrir}
      onKeyDown={gererClavier}
      className="
        group relative overflow-visible
        rounded-2xl border bg-card
        p-4 sm:p-5 text-left
        shadow-sm transition-all duration-300
        hover:-translate-y-1 hover:border-primary/30
        hover:shadow-xl active:scale-[0.99]
        focus-visible:outline-none
        focus-visible:ring-2 focus-visible:ring-primary
      "
    >
      <div className="
        absolute inset-x-0 top-0 h-1
        rounded-t-2xl bg-primary
        opacity-0 transition-opacity duration-300
        group-hover:opacity-100
      " />

      {/* HEADER */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="
            flex h-10 w-10 shrink-0
            items-center justify-center
            rounded-xl bg-primary/10 text-primary
            transition-all duration-300
            group-hover:scale-105 group-hover:bg-primary
            group-hover:text-primary-foreground
          ">
            <IconDirection className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {titreDirection}
            </p>
            <p className="truncate font-bold">
              {transfert.magasinSource}
            </p>
          </div>
        </div>

        <div
          className="flex shrink-0 items-center gap-1"
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
        >
          {transfert.estAffecteLivraison && (
            <div
              title="Déjà affecté à une tournée"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-muted"
            >
              <Truck className="h-4 w-4 text-muted-foreground" />
            </div>
          )}

          <Badge
            variant={badgeVariantPourStatut(transfert.statut)}
            className="whitespace-nowrap text-[10px] uppercase"
          >
            {statutLabel(transfert.statut)}
          </Badge>

          {actions.length > 0 && <ActionMenu items={actions} />}
        </div>
      </div>

      {/* TRAJET */}
      <div className="mt-5 rounded-xl bg-muted/40 p-3">
        <div className="flex flex-col gap-1 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Source
            </span>
            <span className="font-medium">
              {transfert.magasinSource}
            </span>
          </div>

          <div className="flex items-center gap-2 text-muted-foreground">
            <ArrowDownToLine className="h-3.5 w-3.5" />
            vers
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Destination
            </span>
            <span className="truncate font-semibold text-primary">
              {transfert.magasinDestination}
            </span>
          </div>
        </div>
      </div>

      {/* DATE */}
      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {transfert.date}
        </p>
        <span className="text-xs font-medium text-primary opacity-70 transition-opacity group-hover:opacity-100">
          Voir le détail
        </span>
      </div>

      {/* PRODUITS */}
      <div className="mt-4 space-y-2">
        {lignes.length === 0 ? (
          <div className="rounded-xl border bg-background px-3 py-3 text-xs text-muted-foreground">
            Aucun produit
          </div>
        ) : (
          // ✅ On affiche uniquement le 1er produit (slice 0 -> 1)
          lignes.slice(0, 1).map((ligne, index) => (
            <div
              key={`${ligne.produit}-${index}`}
              className="rounded-xl border bg-background px-3 py-2.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-2">
                  <Package className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">
                      {ligne.produit}
                    </p>
                    {ligne.categorie && (
                      <p className="truncate text-[10px] text-muted-foreground">
                        {ligne.categorie}
                      </p>
                    )}
                  </div>
                </div>
                <span className="shrink-0 text-xs font-bold tabular-nums text-primary">
                  ×{ligne.quantite}
                </span>
              </div>

              {/* EQUIVALENCE */}
              <div className="mt-2 rounded-lg bg-primary/5 px-2.5 py-1.5">
                <p className="text-[10px] text-muted-foreground">
                  Équivalence
                </p>
                <p className="text-[11px] font-semibold text-primary">
                  {ligne.uniteEquivalence ||
                    `${ligne.equivalence || ''} ${ligne.uniteDetail || ''}/${ligne.uniteGros || ''}`}
                </p>
              </div>
            </div>
          ))
        )}

        {/* ✅ On calcule le reste à partir de 1 */}
        {lignes.length > 1 && (
          <p className="pt-1 text-xs text-muted-foreground">
            + {lignes.length - 1} autre(s) produit(s)
          </p>
        )}
      </div>
    </div>
  );
}