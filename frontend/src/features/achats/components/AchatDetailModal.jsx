
import { useEffect, useState } from 'react';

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
  X,
} from 'lucide-react';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

function formatMontant(value) {
  return Number(value || 0).toLocaleString('fr-FR', {
    maximumFractionDigits: 0,
  });
}

function formatDate(value) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function getSousTotal(ligne) {
  return (
    (Number(ligne.quantite) || 0) *
    (Number(ligne.prixUnitaire) || 0)
  );
}

export function AchatDetailModal({
  achatId,
  open,
  onOpenChange,
}) {
  const { token } = useAuth();

  const [achat, setAchat] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [exporting, setExporting] = useState(false);

  /*
   * =========================================================
   * CHARGEMENT DE L'ACHAT
   * =========================================================
   */

  useEffect(() => {
    if (!open || !achatId || !token) {
      return;
    }

    let cancelled = false;

    async function chargerAchat() {
      setLoading(true);
      setError(null);
      setAchat(null);

      try {
        const data = await achatsApi.show(achatId, token);

        if (!cancelled) {
          setAchat(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err?.message ||
              "Erreur lors du chargement de l'achat."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    chargerAchat();

    return () => {
      cancelled = true;
    };
  }, [open, achatId, token]);

  /*
   * =========================================================
   * EXPORT PDF
   * =========================================================
   */

  async function telechargerPdf() {
    if (!achatId || !token || exporting) return;

    setExporting(true);
    setError(null);

    let url = null;

    try {
      const baseUrl = import.meta.env.VITE_API_BASE_URL;

      if (!baseUrl) {
        throw new Error(
          "L'URL de l'API n'est pas configurée."
        );
      }

      const apiBase = baseUrl.replace(/\/+$/, '');

      const response = await fetch(
        `${apiBase}/achats/${encodeURIComponent(achatId)}/export/pdf`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(
          "Impossible de générer le PDF."
        );
      }

      const blob = await response.blob();

      if (blob.type !== 'application/pdf' && blob.size === 0) {
        throw new Error('Le fichier PDF généré est vide.');
      }

      url = URL.createObjectURL(blob);

      const lien = document.createElement('a');

      const fournisseur = (
        achat?.fournisseur || 'rapport'
      ).replace(/[^a-zA-Z0-9_-]/g, '-');

      lien.href = url;
      lien.download = `achat-${fournisseur}.pdf`;

      document.body.appendChild(lien);
      lien.click();
      lien.remove();

    } catch (err) {
      setError(
        err?.message ||
          "Erreur lors de l'export PDF."
      );
    } finally {
      if (url) {
        window.setTimeout(() => {
          URL.revokeObjectURL(url);
        }, 1000);
      }

      setExporting(false);
    }
  }

  const lignes = Array.isArray(achat?.lignes)
    ? achat.lignes
    : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>

      <DialogContent
        className="
          flex flex-col
          w-[calc(100vw-1rem)]
          sm:max-w-5xl
          max-h-[92dvh]
          overflow-hidden
          rounded-2xl
          p-4 sm:p-6
        "
      >

        {/* =================================================
            EN-TÊTE FIXE
        ================================================= */}

        <DialogHeader className="shrink-0 border-b pb-4">
          <div className="flex items-center justify-between gap-3">

            <div className="flex min-w-0 items-center gap-3">

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Package className="h-5 w-5" />
              </div>

              <div className="min-w-0">
                <DialogTitle className="truncate text-base sm:text-xl">
                  {achat
                    ? `Achat — ${achat.fournisseur}`
                    : "Détail de l'achat"}
                </DialogTitle>

                {achat && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {lignes.length} produit(s) dans cet achat
                  </p>
                )}
              </div>

            </div>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onOpenChange(false)}
              aria-label="Fermer"
              className="shrink-0"
            >
              <X className="h-5 w-5" />
            </Button>

          </div>
        </DialogHeader>

        {/* =================================================
            CONTENU DÉFILANT
        ================================================= */}

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-4 pr-1">

          {error && (
            <div className="mb-4 flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="min-w-0 break-words">{error}</span>
            </div>
          )}

          {/* CHARGEMENT */}

          {loading && (
            <div className="flex min-h-[250px] flex-col items-center justify-center gap-3 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />

              <p className="text-sm">
                Chargement des détails de l'achat...
              </p>
            </div>
          )}

          {/* ERREUR SANS DONNÉES */}

          {!loading && error && !achat && (
            <div className="flex min-h-[200px] flex-col items-center justify-center text-center">
              <AlertCircle className="mb-3 h-8 w-8 text-destructive" />

              <p className="font-semibold">
                Impossible d'afficher cet achat
              </p>
            </div>
          )}

          {/* CONTENU DE L'ACHAT */}

          {!loading && achat && (
            <div className="space-y-5">

              {/* INFORMATIONS GÉNÉRALES */}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

                <div className="min-w-0 rounded-xl border bg-muted/30 p-3 sm:p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <Truck className="h-4 w-4 shrink-0" />
                    Fournisseur
                  </div>

                  <p className="mt-2 break-words text-sm font-bold">
                    {achat.fournisseur}
                  </p>
                </div>

                <div className="min-w-0 rounded-xl border bg-muted/30 p-3 sm:p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <CalendarDays className="h-4 w-4 shrink-0" />
                    Date
                  </div>

                  <p className="mt-2 break-words text-sm font-bold">
                    {formatDate(achat.date)}
                  </p>
                </div>

                <div className="min-w-0 rounded-xl border bg-primary/5 p-3 sm:p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <Store className="h-4 w-4 shrink-0" />
                    Destination
                  </div>

                  <p className="mt-2 break-words text-sm font-bold">
                    {achat.magasin?.nom || 'Magasin central'}
                  </p>
                </div>

              </div>

              {/* TITRE DES PRODUITS */}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-semibold">
                    Produits achetés
                  </h3>

                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Détail des quantités et des prix
                  </p>
                </div>

                <Badge variant="secondary">
                  {lignes.length} produit(s)
                </Badge>
              </div>

              {/* TABLEAU ORDINATEUR */}

              {lignes.length > 0 ? (
                <>

                  <div className="hidden overflow-x-auto rounded-xl border lg:block">
                    <Table className="min-w-[850px] table-fixed">

                      <TableHeader>
                        <TableRow className="bg-muted/50">
                          <TableHead className="w-[25%]">
                            Produit
                          </TableHead>

                          <TableHead className="w-[19%]">
                            Catégorie
                          </TableHead>

                          <TableHead className="w-[19%]">
                            Équivalence
                          </TableHead>

                          <TableHead className="w-[9%] text-right">
                            Qté
                          </TableHead>

                          <TableHead className="w-[14%] text-right">
                            Prix unitaire
                          </TableHead>

                          <TableHead className="w-[14%] text-right">
                            Sous-total
                          </TableHead>
                        </TableRow>
                      </TableHeader>

                      <TableBody>
                        {lignes.map((ligne, index) => {
                          const produit = ligne.produit ?? {};

                          const quantite =
                            Number(ligne.quantite) || 0;

                          const prix =
                            Number(ligne.prixUnitaire) || 0;

                          return (
                            <TableRow key={ligne.id ?? index}>

                              <TableCell className="whitespace-normal break-words align-top font-semibold">
                                {produit.nom || 'Produit sans nom'}
                              </TableCell>

                              <TableCell className="whitespace-normal break-words align-top text-sm text-muted-foreground">
                                {produit.categorie || '—'}
                              </TableCell>

                              <TableCell className="whitespace-normal break-words align-top text-sm text-muted-foreground">
                                {produit.uniteEquivalence || '—'}
                              </TableCell>

                              <TableCell className="text-right align-top tabular-nums whitespace-nowrap">
                                {formatMontant(quantite)}
                              </TableCell>

                              <TableCell className="text-right align-top tabular-nums whitespace-nowrap">
                                {formatMontant(prix)} F
                              </TableCell>

                              <TableCell className="text-right align-top font-semibold tabular-nums whitespace-nowrap">
                                {formatMontant(getSousTotal(ligne))} F
                              </TableCell>

                            </TableRow>
                          );
                        })}
                      </TableBody>

                    </Table>
                  </div>

                  {/* CARTES TABLETTE ET MOBILE */}

                  <div className="space-y-3 lg:hidden">

                    {lignes.map((ligne, index) => {
                      const produit = ligne.produit ?? {};

                      const quantite =
                        Number(ligne.quantite) || 0;

                      const prix =
                        Number(ligne.prixUnitaire) || 0;

                      return (
                        <div
                          key={ligne.id ?? index}
                          className="min-w-0 rounded-xl border bg-card p-3 sm:p-4"
                        >

                          {/* IDENTITÉ PRODUIT */}

                          <div className="flex items-start gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                              <Package className="h-4 w-4" />
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="break-words text-sm font-semibold">
                                {produit.nom || 'Produit sans nom'}
                              </p>

                              <p className="mt-1 break-words text-xs text-muted-foreground">
                                {produit.categorie || 'Sans catégorie'}
                              </p>
                            </div>

                            <Badge variant="outline" className="shrink-0 text-[10px]">
                              #{index + 1}
                            </Badge>
                          </div>

                          {/* ÉQUIVALENCE */}

                          {produit.uniteEquivalence && (
                            <div className="mt-3 rounded-lg bg-muted/40 px-3 py-2">
                              <p className="text-[10px] font-medium uppercase text-muted-foreground">
                                Équivalence
                              </p>

                              <p className="mt-1 break-words text-xs font-medium">
                                {produit.uniteEquivalence}
                              </p>
                            </div>
                          )}

                          {/* PRIX ET QUANTITÉ */}

                          <div className="mt-3 grid grid-cols-2 gap-3">

                            <div>
                              <p className="text-xs text-muted-foreground">
                                Quantité
                              </p>

                              <p className="mt-1 text-sm font-semibold tabular-nums">
                                {formatMontant(quantite)}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs text-muted-foreground">
                                Prix unitaire
                              </p>

                              <p className="mt-1 text-sm font-semibold tabular-nums">
                                {formatMontant(prix)} F
                              </p>
                            </div>

                          </div>

                          {/* SOUS-TOTAL */}

                          <div className="mt-3 flex items-center justify-between gap-2 border-t pt-3">
                            <span className="text-xs font-medium text-muted-foreground">
                              Sous-total
                            </span>

                            <span className="text-base font-bold tabular-nums text-primary">
                              {formatMontant(getSousTotal(ligne))} F
                            </span>
                          </div>

                        </div>
                      );
                    })}

                  </div>

                </>
              ) : (
                <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                  Aucun produit enregistré dans cet achat.
                </div>
              )}

              {/* TOTAL */}

              <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">

                  <div>
                    <p className="text-sm font-semibold">
                      Total de l'achat
                    </p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      {lignes.length} produit(s)
                    </p>
                  </div>

                  <p className="text-xl font-black tabular-nums text-primary sm:text-2xl">
                    {formatMontant(achat.montantTotal)} F
                  </p>

                </div>
              </div>

            </div>
          )}
        </div>

        {/* =================================================
            PIED FIXE
        ================================================= */}

        <DialogFooter className="shrink-0 border-t bg-background pt-4 flex-col-reverse sm:flex-row">

          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="w-full sm:w-auto"
          >
            Fermer
          </Button>

          <Button
            type="button"
            onClick={telechargerPdf}
            disabled={!achat || loading || exporting}
            className="w-full gap-2 sm:w-auto"
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileText className="h-4 w-4" />
            )}

            {exporting ? 'Génération du PDF...' : 'Exporter le rapport'}
          </Button>

        </DialogFooter>

      </DialogContent>
    </Dialog>
  );
}
