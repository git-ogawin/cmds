import {
  ArrowRight,
  Package,
} from 'lucide-react';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { Badge } from '@/components/ui/badge';

function badgeVariantPourStatut(statut) {
  if (statut === 'livre') {
    return 'success';
  }

  if (statut === 'annule') {
    return 'destructive';
  }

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

export function TransfertDetailModal({
  transfert,
  open,
  onOpenChange,
}) {
  if (!transfert) {
    return null;
  }

  const lignes = Array.isArray(
    transfert.lignes
  )
    ? transfert.lignes
    : [];

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <DialogContent
        className="
          w-[calc(100%-1.5rem)]
          sm:max-w-xl
          max-h-[90vh]
          overflow-y-auto
        "
      >
        <DialogHeader>
          <DialogTitle className="
            flex flex-col gap-3
          ">
            <div className="
              flex flex-wrap
              items-center gap-2
            ">
              <span>
                Détail du transfert
              </span>

              <Badge
                variant={badgeVariantPourStatut(
                  transfert.statut
                )}
              >
                {statutLabel(
                  transfert.statut
                )}
              </Badge>
            </div>

            <div className="
              flex flex-wrap
              items-center gap-2
              text-sm font-normal
            ">
              <span className="font-semibold">
                {transfert.magasinSource}
              </span>

              <ArrowRight className="
                h-4 w-4
                text-muted-foreground
              " />

              <span className="
                font-semibold
                text-primary
              ">
                {transfert.magasinDestination}
              </span>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="
          mt-2 space-y-4
        ">
          {/* INFORMATIONS */}
          <div className="
            grid grid-cols-1
            gap-3 sm:grid-cols-2
          ">
            <div className="
              rounded-xl
              bg-muted/50
              p-3
            ">
              <p className="
                text-xs
                text-muted-foreground
              ">
                Date
              </p>

              <p className="
                mt-1 font-semibold
              ">
                {transfert.date}
              </p>
            </div>

            <div className="
              rounded-xl
              bg-muted/50
              p-3
            ">
              <p className="
                text-xs
                text-muted-foreground
              ">
                Tournée
              </p>

              <p className="
                mt-1 font-semibold
              ">
                {transfert.estAffecteLivraison
                  ? 'Affecté à une tournée'
                  : 'Aucune tournée'}
              </p>
            </div>
          </div>

          {/* PRODUITS */}
          <div>
            <div className="
              mb-3 flex
              items-center gap-2
            ">
              <Package className="
                h-4 w-4
                text-primary
              " />

              <h3 className="
                font-semibold
              ">
                Produits transférés
              </h3>
            </div>

            <div className="
              max-h-[45vh]
              overflow-y-auto
              space-y-2
              pr-1
            ">
              {lignes.length === 0 ? (
                <div className="
                  rounded-xl
                  border border-dashed
                  p-6 text-center
                  text-sm
                  text-muted-foreground
                ">
                  Aucun produit.
                </div>
              ) : (
                lignes.map(
                  (ligne, index) => (
                    <div
                      key={`${ligne.produit}-${index}`}
                      className="
                        rounded-xl
                        border
                        bg-card
                        p-3
                      "
                    >
                      <div className="
                        flex items-start
                        justify-between
                        gap-3
                      ">
                        <div className="min-w-0">
                          <p className="
                            font-semibold
                            text-sm
                          ">
                            {ligne.produit}
                          </p>

                          {ligne.categorie && (
                            <p className="
                              mt-0.5
                              text-xs
                              text-muted-foreground
                            ">
                              {ligne.categorie}
                            </p>
                          )}
                        </div>

                        <div className="
                          shrink-0
                          rounded-lg
                          bg-primary/10
                          px-2.5 py-1
                          text-xs font-bold
                          text-primary
                        ">
                          ×{ligne.quantite}
                        </div>
                      </div>

                      <div className="
                        mt-3
                        rounded-lg
                        bg-muted/50
                        px-3 py-2
                      ">
                        <p className="
                          text-[10px]
                          text-muted-foreground
                        ">
                          Équivalence
                        </p>

                        <p className="
                          mt-0.5
                          text-xs font-semibold
                          text-primary
                        ">
                          {ligne.uniteEquivalence ||
                            `${ligne.equivalence || ''} ${ligne.uniteDetail || ''}/${ligne.uniteGros || ''}`}
                        </p>
                      </div>
                    </div>
                  )
                )
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}