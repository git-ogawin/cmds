import {
  useEffect,
  useMemo,
  useState,
} from 'react';

import { useMagasins } from '@/features/magasins/hooks/useMagasins';
import { useStock } from '../hooks/useStock';

import { stockApi } from '@/api/stock';
import { useAuth } from '@/auth/useAuth';
import { ROLES } from '@/auth/roles';

import { TYPE_MAGASIN } from '@/constants/enums';

import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Package,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

import { Input } from '@/components/ui/input';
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

import { ActionMenu } from '@/components/shared/ActionMenu';

import { StockPrixFormModal } from '../components/StockPrixFormModal';
import { DeclarerPerteModal } from '../components/DeclarerPerteModal';

const PRODUITS_PAR_PAGE = 12;

function formatNumber(value, maximumFractionDigits = 3) {
  const number = Number(value);
  if (!Number.isFinite(number)) return '0';
  return number.toLocaleString('fr-FR', { maximumFractionDigits });
}

function formatPrice(value) {
  if (value === null || value === undefined || value === '') return 'Non défini';
  return `${formatNumber(value, 2)} F`;
}

function StockSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3, 4, 5, 6].map((item) => (
        <div key={item} className="h-14 w-full animate-pulse rounded-lg bg-muted" />
      ))}
    </div>
  );
}

export default function StockPage() {
  const { user, token } = useAuth();
  const isAdmin = user?.roles?.includes(ROLES.ADMIN);
  // a cote de isAdmin
  const estGerantMagasinCentral = user?.magasin?.type === TYPE_MAGASIN.ENTREPOT_CENTRAL;
  const peutChoisirMagasin = isAdmin || estGerantMagasinCentral;
  // a cote de peutChoisirMagasin
  
  const { magasins, loading: loadingMagasins } = useMagasins();

  const [selectedMagasinId, setSelectedMagasinId] = useState(user?.magasin?.id || user?.magasinId || '');
  const peutModifierStock = isAdmin || selectedMagasinId === user?.magasin?.id;
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [isPrixModalOpen, setIsPrixModalOpen] = useState(false);
  const [editingStock, setEditingStock] = useState(null);
  const [perteStock, setPerteStock] = useState(null);

  const [actionError, setActionError] = useState(null);
  const [actionSuccess, setActionSuccess] = useState(null);
  
  // État pour l'export
  const [isExporting, setIsExporting] = useState(false);

  // =========================================================
  // MAGASIN CENTRAL PRIORITAIRE
  // =========================================================
  const magasinsTries = useMemo(() => {
    if (!Array.isArray(magasins)) return [];
    return [...magasins].sort((a, b) => {
      const aCentral = a.type === TYPE_MAGASIN.ENTREPOT_CENTRAL;
      const bCentral = b.type === TYPE_MAGASIN.ENTREPOT_CENTRAL;
      if (aCentral && !bCentral) return -1;
      if (!aCentral && bCentral) return 1;
      return String(a.nom || '').localeCompare(String(b.nom || ''), 'fr');
    });
  }, [magasins]);

  useEffect(() => {
    if (!isAdmin || magasinsTries.length === 0) return;
    const entrepotCentral = magasinsTries.find((m) => m.type === TYPE_MAGASIN.ENTREPOT_CENTRAL);
    if (entrepotCentral && !selectedMagasinId) {
      setSelectedMagasinId(entrepotCentral.id);
      return;
    }
    if (!selectedMagasinId) setSelectedMagasinId(magasinsTries[0].id);
  }, [isAdmin, magasinsTries, selectedMagasinId]);

  useEffect(() => {
    setPage(1);
    setSearch('');
  }, [selectedMagasinId]);

  // =========================================================
  // CHARGEMENT STOCK
  // =========================================================
  const { stocks, loading: loadingStock, error: stockError, refetch } = useStock(selectedMagasinId);

  // =========================================================
  // RECHERCHE & PAGINATION
  // =========================================================
  const filteredStocks = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return stocks;
    return stocks.filter((stock) => 
      (stock.produit?.nom?.toLowerCase() || '').includes(s) ||
      (stock.produit?.categorie?.toLowerCase() || '').includes(s)
    );
  }, [stocks, search]);

  const totalPages = Math.max(1, Math.ceil(filteredStocks.length / PRODUITS_PAR_PAGE));

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const stocksPage = useMemo(() => {
    const start = (page - 1) * PRODUITS_PAR_PAGE;
    return filteredStocks.slice(start, start + PRODUITS_PAR_PAGE);
  }, [filteredStocks, page]);

  const debutAffichage = filteredStocks.length === 0 ? 0 : (page - 1) * PRODUITS_PAR_PAGE + 1;
  const finAffichage = Math.min(page * PRODUITS_PAR_PAGE, filteredStocks.length);

  const statistiques = useMemo(() => {
    let total = 0, stockBas = 0, ruptures = 0;
    stocks.forEach((stock) => {
      const q = Number(stock.quantite) || 0;
      total += q;
      if (q <= 0) ruptures++;
      else if (q < 10) stockBas++;
    });
    return { references: stocks.length, total, stockBas, ruptures };
  }, [stocks]);

  // =========================================================
  // ACTIONS
  // =========================================================
  const handleOpenEditPrix = (stock) => {
    setActionError(null); setActionSuccess(null);
    setEditingStock(stock); setIsPrixModalOpen(true);
  };

  const handleUpdatePrix = async (data) => {
    if (!editingStock) return;
    setActionError(null); setActionSuccess(null);
    try {
      await stockApi.updatePrix(editingStock.id, data, token);
      await refetch();
      setIsPrixModalOpen(false); setEditingStock(null);
      setActionSuccess('Les prix du magasin ont été mis à jour.');
    } catch (err) {
      setActionError(err?.message || 'Erreur lors de la mise à jour des prix.');
    }
  };

  const handleOpenPerte = (stock) => {
    setActionError(null); setActionSuccess(null);
    setPerteStock({
      produitId: stock.produit.id,
      produitNom: stock.produit.nom,
      magasinId: selectedMagasinId,
      magasinNom: magasinsTries.find((m) => m.id === selectedMagasinId)?.nom || '',
      quantiteDisponible: stock.quantite,
      unite: stock.produit.uniteGros,
    });
  };

  const handlePerteDeclaree = async () => {
    await refetch();
    setPage(1);
    setActionSuccess('La perte a été enregistrée et le stock a été actualisé.');
  };

  const handleSearchChange = (value) => {
    setSearch(value); setPage(1);
  };

  const allerPage = (np) => {
    if (np < 1 || np > totalPages) return;
    setPage(np);
  };

  // NOUVELLE FONCTION : EXPORT CATALOGUE
  const handleExportCatalogue = async () => {
    if (!selectedMagasinId) return;
    setIsExporting(true);
    setActionError(null);
    try {
      const blob = await stockApi.exportCatalogue(selectedMagasinId, token);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      const magasinNom = magasinsTries.find((m) => m.id === selectedMagasinId)?.nom || 'magasin';
      const safeName = magasinNom.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      
      link.setAttribute('download', `catalogue-${safeName}.svg`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setActionError(err.message || "Erreur lors de l'export du catalogue.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="w-full space-y-6 p-4 md:p-6">

      {/* HEADER */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Boxes className="h-6 w-6" />
            Gestion du stock
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {peutChoisirMagasin ? 'Visualisez et gérez les stocks de vos différents points de vente.' : 'Visualisez et gérez le stock de votre point de vente.'}
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={loadingStock} className="w-full sm:w-auto">
            <RefreshCw className={`mr-2 h-4 w-4 ${loadingStock ? 'animate-spin' : ''}`} />
            Actualiser
          </Button>

          {/* BOUTON EXPORT CATALOGUE */}
          <Button 
            variant="default" 
            size="sm" 
            onClick={handleExportCatalogue} 
            disabled={isExporting || !selectedMagasinId || loadingStock}
            className="w-full sm:w-auto"
          >
            {isExporting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            Exporter le catalogue
          </Button>
        </div>
      </div>

      {/* ERREURS / SUCCÈS */}
      {(actionError || stockError) && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {actionError || stockError}
        </div>
      )}
      {actionSuccess && (
        <div className="flex items-center gap-2 rounded-lg border border-success/20 bg-success/10 p-3 text-sm text-success">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {actionSuccess}
        </div>
      )}

      {/* FILTRES */}
      <Card>
        <CardContent className="p-4">
          <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Rechercher un produit ou une catégorie..."
                className="pl-9"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="whitespace-nowrap text-sm font-medium">Magasin</label>
              {loadingMagasins ? (
                <div className="flex h-9 flex-1 items-center justify-center rounded-md border">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              ) : (
               // le select : remplace isAdmin par peutChoisirMagasin aux deux endroits
                <select
                  value={selectedMagasinId}
                  onChange={(e) => { setSelectedMagasinId(e.target.value); setPage(1); }}
                  disabled={!peutChoisirMagasin}
                  className="..."
                >
                  {peutChoisirMagasin ? (
                    magasinsTries.map((magasin) => (
                      <option key={magasin.id} value={magasin.id}>
                        {magasin.type === TYPE_MAGASIN.ENTREPOT_CENTRAL ? `⭐ ${magasin.nom}` : magasin.nom}
                      </option>
                    ))
                  ) : (
                    <option value={selectedMagasinId}>{user?.magasin?.nom || 'Mon magasin'}</option>
                  )}
                </select>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* STATISTIQUES */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Références</p>
                <p className="mt-1 text-2xl font-bold">{loadingStock ? '—' : statistiques.references}</p>
              </div>
              <Package className="h-5 w-5 text-primary" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Stock bas</p>
                <p className="mt-1 text-2xl font-bold text-warning">{loadingStock ? '—' : statistiques.stockBas}</p>
              </div>
              <AlertTriangle className="h-5 w-5 text-warning" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Ruptures</p>
                <p className="mt-1 text-2xl font-bold text-destructive">{loadingStock ? '—' : statistiques.ruptures}</p>
              </div>
              <Boxes className="h-5 w-5 text-destructive" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Quantité totale</p>
                <p className="mt-1 text-2xl font-bold">{loadingStock ? '—' : formatNumber(statistiques.total)}</p>
              </div>
              <Boxes className="h-5 w-5 text-primary" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* INVENTAIRE */}
      <Card className="overflow-visible">
        <CardHeader className="border-b">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Inventaire</CardTitle>
            {!loadingStock && filteredStocks.length > 0 && (
              <span className="text-sm text-muted-foreground">
                Affichage {debutAffichage}–{finAffichage} sur {filteredStocks.length}
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-visible">
          {loadingStock ? (
            <div className="p-4"><StockSkeleton /></div>
          ) : filteredStocks.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-muted">
                <Boxes className="h-7 w-7 text-muted-foreground" />
              </div>
              <h3 className="font-semibold">{search ? 'Aucun produit trouvé' : 'Aucun stock enregistré'}</h3>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                {search ? 'Essayez une autre recherche.' : 'Ce magasin ne possède actuellement aucun stock enregistré.'}
              </p>
            </div>
          ) : (
            <>
              <div className="w-full overflow-x-auto overflow-y-visible">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Produit</TableHead>
                      <TableHead className="hidden lg:table-cell">Équivalence</TableHead>
                      <TableHead>Stock</TableHead>
                      <TableHead className="hidden md:table-cell text-center">Statut</TableHead>
                      <TableHead className="text-center">Prix</TableHead>
                     
                      {peutModifierStock && (
                        <TableHead className="relative z-40 w-[70px] text-center">Actions</TableHead>
                      )}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stocksPage.map((stock) => {
                      const quantite = Number(stock.quantite) || 0;
                      const isRupture = quantite <= 0;
                      const isLowStock = quantite > 0 && quantite < 10;

                      return (
                        <TableRow key={stock.id} className="group">
                          <TableCell className="align-top">
                            <div className="min-w-[100px]">
                              <p className="font-medium leading-tight">{stock.produit.nom}</p>
                              <p className="mt-1 text-xs text-muted-foreground">{stock.produit.categorie}</p>
                            </div>
                          </TableCell>
                          <TableCell className="hidden lg:table-cell align-top">
                            <span className="text-sm text-muted-foreground whitespace-nowrap">
                              1 {stock.produit.uniteGros} = {stock.produit.equivalence} {stock.produit.uniteDetail}
                            </span>
                          </TableCell>
                          <TableCell className="align-top">
                            <div className="flex flex-col leading-tight">
                              <span className="font-bold tabular-nums whitespace-nowrap">{formatNumber(quantite)}</span>
                              <span className="mt-0.5 text-xs text-muted-foreground whitespace-nowrap">{stock.produit.uniteGros || '—'}</span>
                            </div>
                          </TableCell>
                          <TableCell className="hidden md:table-cell align-top text-center">
                            {isRupture ? (
                              <Badge variant="destructive" className="gap-1 whitespace-nowrap">
                                <AlertTriangle className="h-3 w-3" /> Rupture
                              </Badge>
                            ) : isLowStock ? (
                              <Badge variant="outline" className="gap-1 border-warning/30 bg-warning/10 text-warning whitespace-nowrap">
                                <AlertTriangle className="h-3 w-3" /> Stock bas
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="gap-1 border-success/30 bg-success/10 text-success whitespace-nowrap">
                                <CheckCircle2 className="h-3 w-3" /> En stock
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="align-top text-center">
                            <div className="space-y-0.5 text-xs tabular-nums whitespace-nowrap">
                              <div>Détail : {formatPrice(stock.prixVenteDetail)}</div>
                              <div>Gros : {formatPrice(stock.prixVenteGros)}</div>
                            </div>
                          </TableCell>
                         {peutModifierStock && (
                          <TableCell className="relative z-50 w-[70px] align-top text-center">
                            <div className="relative z-50 flex justify-center">
                              <ActionMenu
                                items={[
                                  { label: 'Modifier les prix', icon: Pencil, onClick: () => handleOpenEditPrix(stock) },
                                  { label: 'Déclarer une perte', icon: Trash2, destructive: true, onClick: () => handleOpenPerte(stock) },
                                ]}
                              />
                            </div>
                          </TableCell>
                        )}
                        
                          
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {totalPages > 1 && (
                <div className="flex flex-col gap-3 border-t p-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-muted-foreground">Page {page} sur {totalPages}</p>
                  <div className="flex items-center justify-center gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => allerPage(page - 1)} disabled={page === 1}>
                      <ChevronLeft className="h-4 w-4" />
                      <span className="hidden sm:inline">Précédent</span>
                    </Button>
                    <div className="flex h-9 min-w-10 items-center justify-center rounded-md border px-3 text-sm font-medium">{page}</div>
                    <Button type="button" variant="outline" size="sm" onClick={() => allerPage(page + 1)} disabled={page === totalPages}>
                      <span className="hidden sm:inline">Suivant</span>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* MODALES */}
      <StockPrixFormModal
        isOpen={isPrixModalOpen}
        onClose={() => { if (!loadingStock) { setIsPrixModalOpen(false); setEditingStock(null); } }}
        onSubmit={handleUpdatePrix}
        stockToEdit={editingStock}
      />
      <DeclarerPerteModal
        open={Boolean(perteStock)}
        onOpenChange={(open) => { if (!open) setPerteStock(null); }}
        stock={perteStock}
        onDeclare={handlePerteDeclaree}
      />
    </div>
  );
}