import { useDashboard } from '../hooks/useDashboard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import StatCard from '@/components/shared/StatCard';

import {
  Loader2,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  Package,
  FileSpreadsheet,
  FileText,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';

import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

import { colors } from '@/theme/colors';
import { useAuth } from '@/auth/useAuth';
import { useNavigate } from 'react-router-dom';

/**
 * ==========================================================
 * SKELETON
 * ==========================================================
 */

function CardSkeleton({ className = '' }) {
  return (
    <Card className={`animate-pulse ${className}`}>
      <CardHeader className="space-y-2">
        <div className="h-4 w-32 rounded bg-muted" />
        <div className="h-7 w-24 rounded bg-muted" />
      </CardHeader>

      <CardContent>
        <div className="h-32 rounded-lg bg-muted/70" />
      </CardContent>
    </Card>
  );
}

function StatCardSkeleton() {
  return (
    <Card className="animate-pulse">
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-3">
            <div className="h-3 w-28 rounded bg-muted" />
            <div className="h-7 w-24 rounded bg-muted" />
          </div>

          <div className="h-11 w-11 rounded-xl bg-muted" />
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * ==========================================================
 * COMPARAISON
 * ==========================================================
 */

function Comparaison({ valeur, label }) {
  if (valeur === null || valeur === undefined) {
    return null;
  }

  const positif = valeur >= 0;
  const Icon = positif ? TrendingUp : TrendingDown;

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
        positif
          ? 'bg-success/10 text-success'
          : 'bg-destructive/10 text-destructive'
      }`}
    >
      <Icon className="h-3.5 w-3.5" />

      <span>
        {positif ? '+' : ''}
        {valeur}%
        {label ? ` ${label}` : ' vs période précédente'}
      </span>
    </div>
  );
}

/**
 * ==========================================================
 * FORMATTERS
 * ==========================================================
 */

function montant(value) {
  return `${Number.parseFloat(value || 0).toLocaleString('fr-FR')} F`;
}

function nombre(value) {
  return Number(value || 0).toLocaleString('fr-FR');
}

/**
 * ==========================================================
 * DASHBOARD
 * ==========================================================
 */

export default function DashboardPage() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const {
    data,
    loading,
    error,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
  } = useDashboard();

  /**
   * ========================================================
   * EXPORT
   * ========================================================
   */

  async function telecharger(format) {
    try {
      const url =
        `${import.meta.env.VITE_API_BASE_URL}/dashboard/export/${format}` +
        `?startDate=${startDate}&endDate=${endDate}`;

      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        throw new Error('Impossible de générer le rapport.');
      }

      const blob = await res.blob();

      const lien = document.createElement('a');
      lien.href = URL.createObjectURL(blob);

      lien.download =
        `rapport-${startDate}-${endDate}.` +
        (format === 'excel' ? 'xlsx' : 'pdf');

      document.body.appendChild(lien);
      lien.click();
      lien.remove();

      URL.revokeObjectURL(lien.href);
    } catch (err) {
      console.error(err);
    }
  }

  /**
   * ========================================================
   * LOADING
   * ========================================================
   */

  if (loading || !data) {
    return (
  <div className="w-full min-w-0 space-y-4 sm:space-y-5 lg:space-y-6">
    {/* Header */}
       <div className="w-full overflow-hidden rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="space-y-2">
            <div className="h-7 w-48 animate-pulse rounded bg-muted" />
            <div className="h-4 w-72 animate-pulse rounded bg-muted" />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="h-10 w-full animate-pulse rounded bg-muted sm:w-40" />
            <div className="h-10 w-full animate-pulse rounded bg-muted sm:w-40" />
          </div>
        </div>
        </div>

        {/* KPI skeletons */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
          <StatCardSkeleton />
        </div>

        {/* Graph skeletons */}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>

        <CardSkeleton className="min-h-[330px]" />
      </div>
    );
  }

  /**
   * ========================================================
   * ALERTES
   * ========================================================
   */

  const listeAlertes =
    data.alertes?.ruptures ??
    data.alertes?.stockBas ??
    [];

  return (
    <div className="w-full space-y-5 p-3 sm:p-5 lg:p-6">
      {/* ====================================================
          HEADER
      ==================================================== */}

      <div className="flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-sm sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            Tableau de bord
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Vue{' '}
            <span className="font-medium text-foreground">
              {data.vue}
            </span>{' '}
            · Activité du{' '}
            <span className="font-medium">
              {data.periode?.debut}
            </span>{' '}
            au{' '}
            <span className="font-medium">
              {data.periode?.fin}
            </span>
          </p>
        </div>

        {/* Filtres + exports */}
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap lg:justify-end">
          <Input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full sm:w-auto"
          />

          <Input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full sm:w-auto"
          />

          {(data.vue === 'admin' || data.vue === 'comptable') && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => telecharger('excel')}
                className="gap-2"
              >
                <FileSpreadsheet className="h-4 w-4" />
                <span>Excel</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => telecharger('pdf')}
                className="gap-2"
              >
                <FileText className="h-4 w-4" />
                <span>PDF</span>
              </Button>
            </>
          )}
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
              className="sm:ml-auto"
              onClick={() => window.location.reload()}
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Réessayer
            </Button>
          </CardContent>
        </Card>
      )}

      {/* ====================================================
          KPI
      ==================================================== */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
         <StatCard
          title="Chiffre d'affaires"
          value={montant(data.kpis.total)}
          icon={TrendingUp}
          variant="default"
        />

        <StatCard
          title="Marge"
          value={montant(data.kpis.marge)}
          icon={ShoppingBag}
          variant="success"
        />

                {/* NOUVELLE CARTE PERTES CLIQUABLE */}
       <button
        type="button"
        onClick={() =>
          navigate(
            `/app/rapports/pertes?startDate=${startDate}&endDate=${endDate}`
          )
        }
        className="group block w-full min-w-0 text-left"
        aria-label={`Voir les pertes du ${startDate} au ${endDate}`}
      >
        <div className="h-full transition-all duration-200 group-hover:-translate-y-1 group-hover:shadow-md group-focus-visible:rounded-xl group-focus-visible:ring-2 group-focus-visible:ring-ring group-focus-visible:ring-offset-2">
          <StatCard
            title="Pertes"
            value={montant(data.pertes?.montant)}
            icon={AlertTriangle}
            variant="warning"
          />
        </div>
        </button>

        {data.vue === 'gerant' ? (
          <StatCard
            title="Ventes aujourd'hui"
            value={nombre(data.ventesDuJour)}
            icon={Package}
            variant="default"
          />
        ) : (
          <button
            type="button"
            onClick={() =>
              navigate(
                `/app/rapports/ventes?startDate=${startDate}&endDate=${endDate}`
              )
            }
            className="group text-left"
          >
            <div className="transition-transform duration-200 group-hover:-translate-y-0.5">
              <StatCard
                title="Nombre de ventes"
                value={nombre(
                  data.kpis.detail.nombre +
                    data.kpis.gros.nombre
                )}
                icon={Package}
                variant="default"
              />
            </div>
          </button>
        )}

        <Card className="overflow-hidden">
          <CardContent className="flex h-full min-h-[112px] flex-col justify-center gap-2 p-4 sm:p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Évolution
            </p>

            <div className="flex flex-wrap gap-2">
              {data.comparaison ? (
                <>
                  <Comparaison
                    valeur={data.comparaison.ca}
                    label="CA"
                  />

                  <Comparaison
                    valeur={data.comparaison.marge}
                    label="Marge"
                  />
                </>
              ) : (
                <span className="text-sm text-muted-foreground">
                  Pas de comparaison disponible
                </span>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ====================================================
          DETAIL / GROS + PRODUITS
      ==================================================== */}

      {data.vue !== 'comptable' && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {/* DETAIL VS GROS */}
          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">
                Détail vs Gros
              </CardTitle>
            </CardHeader>

            <CardContent>
              <div className="h-[260px] w-full sm:h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        {
                          name: 'Détail',
                          value: Number.parseFloat(
                            data.kpis.detail.montant || 0
                          ),
                        },
                        {
                          name: 'Gros',
                          value: Number.parseFloat(
                            data.kpis.gros.montant || 0
                          ),
                        },
                      ]}
                      cx="50%"
                      cy="45%"
                      innerRadius="45%"
                      outerRadius="70%"
                      paddingAngle={5}
                      dataKey="value"
                    >
                      <Cell fill={colors.primary.DEFAULT} />
                      <Cell fill={colors.chart[3]} />
                    </Pie>

                    <Tooltip
                      formatter={(value) =>
                        `${Number(value).toLocaleString(
                          'fr-FR'
                        )} F`
                      }
                    />

                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* REPARTITION PRODUITS */}
          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">
                Répartition par produit
              </CardTitle>
            </CardHeader>

            <CardContent>
              {data.repartitionProduits?.length ? (
                <div className="h-[260px] w-full sm:h-[300px]">
                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                  >
                    <PieChart>
                      <Pie
                        data={data.repartitionProduits.map(
                          (p) => ({
                            name: p.categorie,
                            value: Number.parseFloat(
                              p.montant || 0
                            ),
                          })
                        )}
                        cx="50%"
                        cy="45%"
                        innerRadius="45%"
                        outerRadius="70%"
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {data.repartitionProduits.map(
                          (_, i) => (
                            <Cell
                              key={i}
                              fill={
                                Object.values(
                                  colors.chart
                                )[
                                  i %
                                    Object.keys(
                                      colors.chart
                                    ).length
                                ]
                              }
                            />
                          )
                        )}
                      </Pie>

                      <Tooltip
                        formatter={(value) =>
                          `${Number(value).toLocaleString(
                            'fr-FR'
                          )} F`
                        }
                      />

                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">
                  Aucune donnée produit.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ====================================================
          EVOLUTION CA
      ==================================================== */}

      {data.evolution && (
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">
              Évolution du chiffre d'affaires
            </CardTitle>
          </CardHeader>

          <CardContent>
            <div className="h-[240px] w-full sm:h-[280px] lg:h-[320px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={data.evolution.map((j) => ({
                    ...j,
                    ca: Number.parseFloat(j.ca || 0),
                  }))}
                  margin={{
                    top: 5,
                    right: 10,
                    left: 0,
                    bottom: 5,
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" />

                  <XAxis
                    dataKey="date"
                    tickFormatter={(d) => d.slice(5)}
                    fontSize={10}
                    tickMargin={6}
                    minTickGap={20}
                  />

                  <YAxis
                    fontSize={11}
                    width={60}
                  />

                  <Tooltip
                    formatter={(value) =>
                      `${Number(value).toLocaleString(
                        'fr-FR'
                      )} F`
                    }
                  />

                  <Line
                    type="monotone"
                    dataKey="ca"
                    stroke={colors.primary.DEFAULT}
                    strokeWidth={3}
                    dot={false}
                    activeDot={{
                      r: 5,
                    }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ====================================================
          ALERTES
      ==================================================== */}

      {data.alertes && (
        <Card
          className={
            listeAlertes.length > 0
              ? 'overflow-hidden border-warning/30'
              : 'overflow-hidden border-success/20'
          }
        >
          <CardHeader
            className={
              listeAlertes.length > 0
                ? 'bg-warning/5'
                : 'bg-success/5'
            }
          >
            <div className="flex items-center justify-between gap-3">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                {listeAlertes.length > 0 ? (
                  <AlertTriangle className="h-5 w-5 text-warning" />
                ) : (
                  <CheckCircle2 className="h-5 w-5 text-success" />
                )}

                Alertes
              </CardTitle>

              {listeAlertes.length > 0 && (
                <Badge variant="warning">
                  {listeAlertes.length}
                </Badge>
              )}
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {listeAlertes.length === 0 ? (
              <div className="flex items-center gap-3 p-4 text-sm text-success">
                <CheckCircle2 className="h-5 w-5 shrink-0" />

                <span>
                  Tout va bien, aucun stock bas.
                </span>
              </div>
            ) : (
              <div className="divide-y">
                {listeAlertes.map((a, i) => (
                  <div
                    key={`${a.magasin}-${a.produit}-${i}`}
                    className="flex flex-col gap-2 p-4 transition-colors hover:bg-muted/40 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {a.produit}
                      </p>

                      {a.magasin && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {a.magasin}
                        </p>
                      )}
                    </div>

                    <Badge
                      variant="warning"
                      className="w-fit shrink-0"
                    >
                      Stock : {a.quantite}
                    </Badge>
                  </div>
                ))}
              </div>
            )}

            <div className="border-t px-4 py-3">
              <p className="text-xs text-muted-foreground">
                Livraisons en retard — module
                véhicules/livraisons pas encore construit.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ====================================================
          TOP PRODUITS
      ==================================================== */}

      {data.topProduits && (
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">
              Top produits vendus
            </CardTitle>
          </CardHeader>

          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Produit</TableHead>
                    <TableHead>Quantité</TableHead>
                    <TableHead className="text-right">
                      Montant
                    </TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {data.topProduits.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={3}
                        className="py-8 text-center text-muted-foreground"
                      >
                        Aucun produit vendu sur cette période.
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.topProduits.map((p, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-medium">
                          {p.categorie}
                        </TableCell>

                        <TableCell>
                          {p.quantite}
                        </TableCell>

                        <TableCell className="text-right font-medium">
                          {montant(p.montant)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ====================================================
          PAR MAGASIN
      ==================================================== */}

      {data.parMagasin && (
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">
              Performance par magasin
            </CardTitle>
          </CardHeader>

          <CardContent>
            <div className="h-[260px] w-full sm:h-[300px] lg:h-[340px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.parMagasin.map((m) => ({
                    nom: m.magasin.nom,
                    ca: Number.parseFloat(
                      m.stats.total || 0
                    ),
                    marge: Number.parseFloat(
                      m.stats.marge || 0
                    ),
                  }))}
                  margin={{
                    top: 5,
                    right: 10,
                    left: 0,
                    bottom: 5,
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" />

                  <XAxis
                    dataKey="nom"
                    fontSize={10}
                    tickMargin={8}
                    minTickGap={20}
                    interval="preserveStartEnd"
                  />

                  <YAxis
                    fontSize={11}
                    width={60}
                  />

                  <Tooltip
                    formatter={(value) =>
                      `${Number(value).toLocaleString(
                        'fr-FR'
                      )} F`
                    }
                  />

                  <Legend />

                  <Bar
                    dataKey="ca"
                    fill={colors.primary.DEFAULT}
                    name="CA"
                    radius={[5, 5, 0, 0]}
                  />

                  <Bar
                    dataKey="marge"
                    fill={colors.chart[3]}
                    name="Marge"
                    radius={[5, 5, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-5 overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Magasin</TableHead>
                    <TableHead>CA</TableHead>
                    <TableHead>Marge</TableHead>
                    <TableHead>Ventes</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {data.parMagasin.map((m) => (
                    <TableRow key={m.magasin.id}>
                      <TableCell className="font-medium">
                        {m.magasin.nom}
                      </TableCell>

                      <TableCell>
                        {montant(m.stats.total)}
                      </TableCell>

                      <TableCell>
                        {montant(m.stats.marge)}
                      </TableCell>

                      <TableCell>
                        {nombre(
                          m.stats.detail.nombre +
                            m.stats.gros.nombre
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ====================================================
          DERNIERES VENTES
      ==================================================== */}

      {data.dernieresVentes && (
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">
              Dernières ventes effectuées
            </CardTitle>
          </CardHeader>

          <CardContent className="p-0">
            <div className="w-full overflow-x-auto">
              <Table className="min-w-[90px]">
                <TableHeader>
                  <TableRow>
                    <TableHead className="hidden md:table-cell">Numéro</TableHead>
                    <TableHead>Magasin</TableHead>
                    <TableHead className="hidden lg:table-cell">Type</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead className="whitespace-nowrap text-right">
                      Montant
                    </TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {data.dernieresVentes.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="py-8 text-center text-muted-foreground"
                      >
                        Aucune vente récente.
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.dernieresVentes.map((v) => (
                      <TableRow key={v.numero}>
                        <TableCell className="hidden md:table-cell font-mono text-xs sm:text-sm">
                          {v.numero}
                        </TableCell>

                        <TableCell>
                          {v.magasin}
                        </TableCell>

                        <TableCell className="hidden lg:table-cell">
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
                                : v.statut === 'annulee'
                                ? 'destructive'
                                : 'secondary'
                            }
                          >
                            {v.statut}
                          </Badge>
                        </TableCell>

                        <TableCell className="text-right font-medium">
                          {montant(v.montant)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}