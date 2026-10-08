import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { useAuth } from '@/auth/useAuth';
import { useMagasins } from '@/features/magasins/hooks/useMagasins';
import { dashboardApi } from '@/api/dashboard';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import {
  Loader2,
  AlertCircle,
  ArrowLeft,
  FileSpreadsheet,
  FileText,
  RefreshCw,
  ShoppingBag,
} from 'lucide-react';

/**
 * ==========================================================
 * SKELETON TABLE
 * ==========================================================
 */

function TableSkeleton() {
  return (
    <div className="animate-pulse space-y-3 p-4 sm:p-6">
      {[1, 2, 3, 4, 5, 6].map((row) => (
        <div
          key={row}
          className="grid grid-cols-5 gap-4"
        >
          <div className="h-4 rounded bg-muted" />
          <div className="h-4 rounded bg-muted" />
          <div className="h-4 rounded bg-muted" />
          <div className="h-4 rounded bg-muted" />
          <div className="h-4 rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}

/**
 * ==========================================================
 * FORMAT
 * ==========================================================
 */

function montant(value) {
  return `${Number.parseFloat(value || 0).toLocaleString(
    'fr-FR'
  )} F`;
}

/**
 * ==========================================================
 * PAGE
 * ==========================================================
 */

export default function VentesDetailleesPage() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [searchParams] = useSearchParams();

  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');

  const { magasins } = useMagasins();

  const [magasinId, setMagasinId] = useState('');
  const [ventes, setVentes] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  /**
   * ========================================================
   * CHARGEMENT DES VENTES
   * ========================================================
   */

  const charger = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const resultat = await dashboardApi.ventes(
        token,
        {
          startDate,
          endDate,
          magasinId,
        }
      );

      setVentes(resultat);
    } catch (err) {
      console.error(err);

      setError(
        err?.message ||
          'Erreur lors du chargement des ventes.'
      );
    } finally {
      setLoading(false);
    }
  }, [
    token,
    startDate,
    endDate,
    magasinId,
  ]);

  useEffect(() => {
    charger();
  }, [charger]);

  /**
   * ========================================================
   * EXPORT
   * ========================================================
   */

  async function telecharger(format) {
    try {
      const params = new URLSearchParams();

      if (startDate) {
        params.append('startDate', startDate);
      }

      if (endDate) {
        params.append('endDate', endDate);
      }

      if (magasinId) {
        params.append('magasinId', magasinId);
      }

      const url =
        `${import.meta.env.VITE_API_BASE_URL}` +
        `/dashboard/export/ventes/${format}?${params}`;

      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        throw new Error(
          'Impossible de générer le rapport.'
        );
      }

      const blob = await res.blob();

      const lien = document.createElement('a');

      lien.href = URL.createObjectURL(blob);

      lien.download =
        `ventes-${startDate || 'debut'}-${
          endDate || 'fin'
        }.${format === 'excel' ? 'xlsx' : 'pdf'}`;

      document.body.appendChild(lien);

      lien.click();

      lien.remove();

      URL.revokeObjectURL(lien.href);
    } catch (err) {
      console.error(err);

      setError(
        err?.message ||
          'Erreur lors de la génération du rapport.'
      );
    }
  }

  /**
   * ========================================================
   * TOTAL
   * ========================================================
   */

  const totalVentes = ventes.length;

  const montantTotal = ventes.reduce(
    (total, vente) =>
      total +
      Number.parseFloat(vente.montantTotal || 0),
    0
  );

  /**
   * ========================================================
   * RENDER
   * ========================================================
   */

  return (
    <div className="w-full space-y-5 p-3 sm:p-5 lg:p-6">
      {/* ====================================================
          HEADER
      ==================================================== */}

      <div className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-5">
          {/* Ligne titre */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <Button
                variant="outline"
                size="icon"
                onClick={() =>
                  navigate('/app/dashboard')
                }
                className="shrink-0"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>

              <div className="min-w-0">
                <h1 className="truncate text-xl font-bold tracking-tight sm:text-2xl">
                  Ventes de la période
                </h1>

                <p className="mt-1 text-sm text-muted-foreground">
                  {startDate || '—'}{' '}
                  <span className="mx-1">→</span>{' '}
                  {endDate || '—'}
                </p>
              </div>
            </div>

            {/* Exports */}
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  telecharger('excel')
                }
                className="gap-2"
              >
                <FileSpreadsheet className="h-4 w-4" />
                Excel
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  telecharger('pdf')
                }
                className="gap-2"
              >
                <FileText className="h-4 w-4" />
                PDF
              </Button>
            </div>
          </div>

          {/* Filtres */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex h-10 items-center gap-2 rounded-md border bg-muted/30 px-3 text-sm text-muted-foreground">
              <ShoppingBag className="h-4 w-4" />
              <span>Magasin</span>
            </div>

            <select
              value={magasinId}
              onChange={(e) =>
                setMagasinId(e.target.value)
              }
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20 sm:max-w-xs"
            >
              <option value="">
                Tous les magasins
              </option>

              {magasins.map((m) => (
                <option
                  key={m.id}
                  value={m.id}
                >
                  {m.nom}
                </option>
              ))}
            </select>

            <Button
              variant="ghost"
              size="sm"
              onClick={charger}
              disabled={loading}
              className="w-full sm:w-auto"
            >
              <RefreshCw
                className={`mr-2 h-4 w-4 ${
                  loading ? 'animate-spin' : ''
                }`}
              />

              Actualiser
            </Button>
          </div>
        </div>
      </div>

      {/* ====================================================
          ERREUR
      ==================================================== */}

      {error && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5 shrink-0" />

              <span className="text-sm font-medium">
                {error}
              </span>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={charger}
              className="sm:ml-auto"
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Réessayer
            </Button>
          </CardContent>
        </Card>
      )}

      {/* ====================================================
          MINI KPI
      ==================================================== */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card className="overflow-hidden">
          <CardContent className="flex items-center justify-between p-4 sm:p-5">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Nombre de ventes
              </p>

              <p className="mt-1 text-2xl font-bold">
                {totalVentes.toLocaleString(
                  'fr-FR'
                )}
              </p>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ShoppingBag className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden">
          <CardContent className="flex items-center justify-between p-4 sm:p-5">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Chiffre d'affaires
              </p>

              <p className="mt-1 text-2xl font-bold">
                {montant(montantTotal)}
              </p>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-success/10 text-success">
              <TrendingUpIcon />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ====================================================
          TABLE
      ==================================================== */}

      <Card className="overflow-hidden">
        <CardHeader className="border-b bg-muted/20">
          <CardTitle className="text-base sm:text-lg">
            Liste des ventes
          </CardTitle>
        </CardHeader>

        {loading ? (
          <TableSkeleton />
        ) : (
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead className="hidden md:table-cell">Numéro</TableHead>
                    <TableHead className="hidden lg:table-cell">Magasin</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead className="text-right">
                      Montant
                    </TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {ventes.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="py-12 text-center"
                      >
                        <div className="flex flex-col items-center gap-2">
                          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                            <ShoppingBag className="h-5 w-5 text-muted-foreground" />
                          </div>

                          <p className="font-medium">
                            Aucune vente
                          </p>

                          <p className="text-sm text-muted-foreground">
                            Aucune vente sur cette
                            période.
                          </p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    ventes.map((v) => (
                      <TableRow
                        key={v.id}
                        className="transition-colors hover:bg-muted/40"
                      >
                        <TableCell className="whitespace-nowrap">
                          {new Date(
                            v.date
                          ).toLocaleDateString(
                            'fr-FR'
                          )}
                        </TableCell>

                        <TableCell className="hidden md:table-cell font-mono text-xs sm:text-sm">
                          {v.numero}
                        </TableCell>

                        <TableCell className="hidden lg:table-cell font-medium">
                          {v.magasin}
                        </TableCell>

                        <TableCell>
                          <Badge
                            variant={
                              v.type === 'gros'
                                ? 'secondary'
                                : 'outline'
                            }
                          >
                            {v.type}
                          </Badge>
                        </TableCell>

                        <TableCell>
                          <Badge
                            variant={
                              v.statut === 'livree'
                                ? 'success'
                                : v.statut ===
                                  'annulee'
                                ? 'destructive'
                                : 'secondary'
                            }
                          >
                            {v.statut}
                          </Badge>
                        </TableCell>

                        <TableCell className="whitespace-nowrap text-right font-semibold">
                          {montant(
                            v.montantTotal
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
}

/**
 * Petite icône locale pour éviter un import
 * supplémentaire uniquement pour TrendingUp.
 */
function TrendingUpIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
      <polyline points="16 7 22 7 22 13" />
    </svg>
  );
}