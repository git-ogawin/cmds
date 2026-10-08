import {
  useEffect,
  useState,
} from 'react';

import { useAuth } from '@/auth/useAuth';
import { achatsApi } from '@/api/achats';

import {
  AlertCircle,
  CalendarDays,
  FileText,
  Loader2,
  Package,
  Store,
  Truck,
} from 'lucide-react';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';

import { Button } from '@/components/ui/button';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export function AchatDetailModal({
  achatId,
  open,
  onOpenChange,
}) {
  const { token } = useAuth();

  const [achat, setAchat] =
    useState(null);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState(null);

  const [exporting, setExporting] =
    useState(false);

  useEffect(() => {
    if (!achatId) {
      setAchat(null);
      return;
    }

    setLoading(true);
    setError(null);

    achatsApi
      .show(
        achatId,
        token
      )
      .then(setAchat)
      .catch((err) => {
        setError(
          err?.message ||
            "Erreur lors du chargement de l'achat."
        );
      })
      .finally(() => {
        setLoading(false);
      });
  }, [
    achatId,
    token,
  ]);

  async function telechargerPdf() {
    if (!achatId) {
      return;
    }

    setExporting(true);
    setError(null);

    try {
      const baseUrl =
        import.meta.env
          .VITE_API_BASE_URL;

      const response =
        await fetch(
          `${baseUrl}/achats/${achatId}/export/pdf`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

      if (!response.ok) {
        throw new Error(
          'Impossible de générer le PDF.'
        );
      }

      const blob =
        await response.blob();

      const url =
        URL.createObjectURL(blob);

      const lien =
        document.createElement('a');

      lien.href = url;

      lien.download =
        `achat-${achat?.fournisseur || 'rapport'}.pdf`;

      document.body.appendChild(
        lien
      );

      lien.click();
      lien.remove();

      URL.revokeObjectURL(
        url
      );
    } catch (err) {
      setError(
        err?.message ||
          'Erreur lors de l’export.'
      );
    } finally {
      setExporting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={
        onOpenChange
      }
    >
      <DialogContent className="w-[calc(100%-1rem)] sm:max-w-5xl max-h-[92vh] overflow-hidden rounded-2xl">

        <DialogHeader>

          <DialogTitle className="flex items-center gap-2 text-xl">
            <Package className="h-5 w-5 text-primary" />

            {achat
              ? `Achat — ${achat.fournisseur}`
              : "Détail de l'achat"}
          </DialogTitle>

        </DialogHeader>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : achat ? (
          <div className="flex flex-col gap-5 overflow-y-auto pr-1">

            {/* INFORMATIONS */}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

              <div className="rounded-xl border bg-muted/30 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <Truck className="h-4 w-4" />
                  Fournisseur
                </div>

                <p className="mt-2 font-bold">
                  {achat.fournisseur}
                </p>
              </div>

              <div className="rounded-xl border bg-muted/30 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <CalendarDays className="h-4 w-4" />
                  Date
                </div>

                <p className="mt-2 font-bold">
                  {new Date(
                    achat.date
                  ).toLocaleString(
                    'fr-FR'
                  )}
                </p>
              </div>

              <div className="rounded-xl border bg-primary/5 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <Store className="h-4 w-4" />
                  Destination
                </div>

                <p className="mt-2 font-bold">
                  {achat.magasin?.nom ||
                    'Magasin central'}
                </p>
              </div>

            </div>

            {/* TABLE */}

            <div className="overflow-x-auto rounded-xl border">

              <Table>

                <TableHeader>
                  <TableRow>

                    <TableHead>
                      Produit
                    </TableHead>

                    <TableHead>
                      Catégorie
                    </TableHead>

                    <TableHead>
                      Équivalence
                    </TableHead>

                    <TableHead>
                      Qté
                    </TableHead>

                    <TableHead className="text-right">
                      Prix unitaire
                    </TableHead>

                    <TableHead className="text-right">
                      Sous-total
                    </TableHead>

                  </TableRow>
                </TableHeader>

                <TableBody>

                  {achat.lignes.map(
                    (
                      ligne
                    ) => {

                      const quantite =
                        Number(
                          ligne.quantite
                        ) || 0;

                      const prix =
                        Number(
                          ligne.prixUnitaire
                        ) || 0;

                      return (
                        <TableRow
                          key={
                            ligne.id
                          }
                        >

                          <TableCell className="font-semibold">
                            {
                              ligne
                                .produit
                                .nom
                            }
                          </TableCell>

                          <TableCell className="text-muted-foreground">
                            {
                              ligne
                                .produit
                                .categorie
                            }
                          </TableCell>

                          <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                            {
                              ligne
                                .produit
                                .uniteEquivalence
                            }
                          </TableCell>

                          <TableCell className="tabular-nums">
                            {
                              ligne.quantite
                            }
                          </TableCell>

                          <TableCell className="text-right tabular-nums">
                            {prix.toLocaleString(
                              'fr-FR'
                            )}{' '}
                            F
                          </TableCell>

                          <TableCell className="text-right font-semibold tabular-nums">
                            {(
                              quantite *
                              prix
                            ).toLocaleString(
                              'fr-FR'
                            )}{' '}
                            F
                          </TableCell>

                        </TableRow>
                      );
                    }
                  )}

                </TableBody>

              </Table>

            </div>

            {/* TOTAL */}

            <div className="flex items-center justify-between rounded-2xl border bg-primary/5 p-4">

              <span className="font-semibold">
                Total de l'achat
              </span>

              <span className="text-2xl font-black tabular-nums text-primary">
                {Number(
                  achat.montantTotal
                ).toLocaleString(
                  'fr-FR'
                )}{' '}
                F
              </span>

            </div>

          </div>
        ) : null}

        <DialogFooter className="flex-col-reverse sm:flex-row">

          <Button
            variant="outline"
            onClick={() =>
              onOpenChange(false)
            }
            className="w-full sm:w-auto"
          >
            Fermer
          </Button>

          <Button
            onClick={
              telechargerPdf
            }
            disabled={
              !achat ||
              exporting
            }
            className="gap-2 w-full sm:w-auto"
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileText className="h-4 w-4" />
            )}

            Exporter le rapport
          </Button>

        </DialogFooter>

      </DialogContent>
    </Dialog>
  );
}