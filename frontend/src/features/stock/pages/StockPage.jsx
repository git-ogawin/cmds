import { useState, useEffect } from 'react';
import { useMagasins } from '@/features/magasins/hooks/useMagasins';
import { useStock } from '../hooks/useStock';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { stockApi } from '@/api/stock';
import { useAuth } from '@/auth/useAuth';
import { ROLES } from '@/auth/roles';
import { ActionMenu } from '@/components/shared/ActionMenu';
import { Boxes, Loader2, AlertTriangle, Pencil } from 'lucide-react';
import { StockPrixFormModal } from '../components/StockPrixFormModal'; 

export default function StockPage() {
  const { user, token } = useAuth();
  const isAdmin = user?.roles?.includes(ROLES.ADMIN);
  
  const { magasins, loading: loadingMagasins } = useMagasins();
  
  // Si c'est un gérant, on force son magasin dès le départ. Sinon, vide.
  const [selectedMagasinId, setSelectedMagasinId] = useState(user?.magasin?.id || user?.magasinId || '');
  
  const [isPrixModalOpen, setIsPrixModalOpen] = useState(false);
  const [editingStock, setEditingStock] = useState(null);

  // Si l'utilisateur est Admin, on sélectionne le 1er magasin de la liste au chargement
  useEffect(() => {
    if (isAdmin && magasins.length > 0 && !selectedMagasinId) {
      setSelectedMagasinId(magasins[0].id);
    }
  }, [magasins, selectedMagasinId, isAdmin]);

  const { stocks, loading: loadingStock, refetch } = useStock(selectedMagasinId);

  const handleOpenEditPrix = (stock) => {
    setEditingStock(stock);
    setIsPrixModalOpen(true);
  };

  const handleUpdatePrix = async (data) => {
    try {
      await stockApi.updatePrix(editingStock.id, data, token);
      refetch(); // On rafraîchit les données après mise à jour
      setIsPrixModalOpen(false);
    } catch (err) {
      alert("Erreur lors de la mise à jour des prix.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Gestion du Stock</h2>
        <p className="text-muted-foreground">
          {isAdmin ? "Visualisez les quantités disponibles par point de vente." : "Visualisez les quantités disponibles dans votre point de vente."}
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <CardTitle className="flex items-center gap-2">
              <Boxes className="w-5 h-5" /> Inventaire
            </CardTitle>
            
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-muted-foreground whitespace-nowrap">Magasin :</label>
              {loadingMagasins ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <select 
                  value={selectedMagasinId} 
                  onChange={(e) => setSelectedMagasinId(e.target.value)}
                  disabled={!isAdmin} // <-- Le gérant ne peut pas changer de magasin
                  className="flex h-9 w-full md:w-64 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {/* Si c'est le gérant, on n'affiche que son magasin dans la liste */}
                  {isAdmin ? (
                    magasins.map(m => <option key={m.id} value={m.id}>{m.nom}</option>)
                  ) : (
                    <option value={selectedMagasinId}>{user?.magasin?.nom || 'Mon Magasin'}</option>
                  )}
                </select>
              )}
            </div>
          </div>
        </CardHeader>
        
        <CardContent>
          {loadingStock ? (
            <div className="flex justify-center items-center h-24">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="overflow-x-auto overflow-visible">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Produit</TableHead>
                    <TableHead className="hidden md:table-cell">Équivalence Détail</TableHead>
                    <TableHead className="text-right">Quantité en stock</TableHead>
                    <TableHead className="text-center">Statut</TableHead>
                    <TableHead className="text-center">Prix Magasin</TableHead>
                    <TableHead className="text-center">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stocks.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground py-6">
                        Aucun stock enregistré pour ce magasin.
                      </TableCell>
                    </TableRow>
                  ) : (
                    stocks.map((stock) => {
                      const isLowStock = parseFloat(stock.quantite) < 10;
                      
                      return (
                        <TableRow key={stock.id}>
                          <TableCell className="font-medium">{stock.produit.nom} <span className="text-xs text-muted-foreground block">{stock.produit.categorie}</span></TableCell>
                          <TableCell className="hidden md:table-cell text-muted-foreground text-sm">
                            1 {stock.produit.uniteGros} = {stock.produit.equivalence} {stock.produit.uniteDetail}
                          </TableCell>
                          <TableCell className="text-right tabular-nums font-bold">
                            {parseFloat(stock.quantite).toLocaleString('fr-FR')} 
                            <span className="text-muted-foreground font-normal ml-1">{stock.produit.uniteGros}</span>
                          </TableCell>
                          <TableCell className="text-center">
                            {isLowStock ? (
                              <Badge variant="outline" className="bg-warning/10 text-warning border-warning/20 gap-1">
                                <AlertTriangle className="w-3 h-3" /> Stock Bas
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="bg-success/10 text-success border-success/20">
                                En stock
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-center text-xs tabular-nums">
                            <div>Détail: {parseFloat(stock.prixVenteDetail).toLocaleString('fr-FR')} F</div>
                            <div>Gros: {parseFloat(stock.prixVenteGros).toLocaleString('fr-FR')} F</div>
                          </TableCell>
                          <TableCell className="text-center">
                            <ActionMenu 
                              items={[
                                { label: 'Modifier les prix', icon: Pencil, onClick: () => handleOpenEditPrix(stock) }
                              ]} 
                            />
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          )}
          <StockPrixFormModal 
            isOpen={isPrixModalOpen} 
            onClose={() => setIsPrixModalOpen(false)} 
            onSubmit={handleUpdatePrix}
            stockToEdit={editingStock}
          />
        </CardContent>
      </Card>
    </div>
  );
}