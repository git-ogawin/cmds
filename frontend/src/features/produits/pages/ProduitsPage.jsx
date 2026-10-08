import { useState } from 'react';
import { useAuth } from '@/auth/useAuth';
import { ROLES } from '@/auth/roles';
import { useProduits } from '../hooks/useProduits';
import { TYPE_MAGASIN } from '@/constants/enums';
import { PrixGrosFormModal } from '../components/PrixGrosFormModal';
import { ProduitFormModal } from '../components/ProduitFormModal';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Plus, Pencil, Archive, Package, Loader2 } from 'lucide-react';
import { ActionMenu } from '@/components/shared/ActionMenu';

export default function ProduitsPage() {
  const { user } = useAuth();
  // Seul l'Admin peut éditer le catalogue global
  const canEdit = user?.roles?.includes(ROLES.ADMIN);
  const estGerantMagasinCentral = user?.magasin?.type === TYPE_MAGASIN.ENTREPOT_CENTRAL;
  const canEditPrixGros = canEdit || estGerantMagasinCentral;
  const colonnesVisibles = 4 + (canEdit ? 1 : 0) + (canEditPrixGros ? 1 : 0);


  const { produits, loading, createProduit, updateProduit, updatePrixGrosProduit, archiveProduit } = useProduits();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduit, setEditingProduit] = useState(null);
  const [editingPrixGros, setEditingPrixGros] = useState(null);
  const [isPrixGrosModalOpen, setIsPrixGrosModalOpen] = useState(false);


  const handleOpenCreate = () => {
    setEditingProduit(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (produit) => {
    setEditingProduit(produit);
    setIsModalOpen(true);
  };
  
  const handleOpenEditPrixGros = (produit) => {
  setEditingPrixGros(produit);
  setIsPrixGrosModalOpen(true);
};

const handleSubmitPrixGros = async (prixVenteGros) => {
  await updatePrixGrosProduit(editingPrixGros.id, prixVenteGros);
  setIsPrixGrosModalOpen(false);
};

  const handleSubmit = async (data) => {
    try {
      if (editingProduit) {
        await updateProduit(editingProduit.id, data);
      } else {
        await createProduit(data);
      }
      setIsModalOpen(false);
    } catch (error) {
      console.error("Erreur lors de l'enregistrement:", error);
    }
  };

  const handleArchive = async (id) => {
    if (window.confirm('Voulez-vous vraiment archiver ce produit ?')) {
      try {
        await archiveProduit(id);
      } catch (error) {
        console.error("Erreur lors de l'archivage:", error);
      }
    }
  };

  const formatPrix = (prix) => `${parseFloat(prix).toLocaleString('fr-FR')} F`;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Catalogue Produits</h2>
          <p className="text-muted-foreground">
            {canEdit ? "Gérez vos produits congelés, prix indicatifs et unités de mesure." : "Consultez le catalogue des produits et prix par défaut."}
          </p>
        </div>
        {/* Bouton Ajouter visible seulement par l'Admin */}
        {canEdit && (
          <Button onClick={handleOpenCreate} className="gap-2">
            <Plus className="w-4 h-4" />
            Ajouter un produit
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Package className="w-5 h-5" /> Produits actifs</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center h-24">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="overflow-x-auto overflow-visible">
              <Table>
                <TableHeader>
                  
                  <TableRow>
                    <TableHead>Catégorie</TableHead>
                    <TableHead className="hidden md:table-cell">Nom</TableHead>
                    {canEdit && <TableHead className="text-right">Prix Achat</TableHead>}
                    <TableHead className="text-right">Prix Détail</TableHead>
                    <TableHead className="text-right">Prix Gros</TableHead>
                    {canEditPrixGros && <TableHead className="text-right">Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {produits.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={canEdit ? 6 : 5} className="text-center text-muted-foreground py-6">
                        Aucun produit trouvé.
                      </TableCell>
                    </TableRow>
                  ) : (
                    produits.map((produit) => (
                      <TableRow key={produit.id}>
                        <TableCell className="font-medium">
                          {produit.categorie}
                          <div className="text-xs text-muted-foreground"> {produit.equivalence} {produit.uniteDetail}</div>
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-muted-foreground">{produit.nom}</TableCell>
                        
                        {canEdit && (
                          <TableCell className="text-right tabular-nums text-muted-foreground">
                            <div>{formatPrix(produit.prixAchat)}</div>
                            <div className="text-xs text-muted-foreground">/ {produit.uniteGros}</div>
                          </TableCell>
                        )}
                        <TableCell className="text-right tabular-nums font-medium text-success">
                          <div>{formatPrix(produit.prixVenteDetail)}</div>
                          <div className="text-xs text-muted-foreground">/ {produit.uniteDetail}</div>
                        </TableCell>
                        <TableCell className="text-right tabular-nums font-medium ">
                          <div>{formatPrix(produit.prixVenteGros)}</div>
                          <div className="text-xs text-muted-foreground">/ {produit.uniteGros}</div>
                        </TableCell>
                      
                      {canEditPrixGros && (
                        <TableCell className="text-right">
                          <ActionMenu
                            items={
                              canEdit
                                ? [
                                    { label: 'Modifier', icon: Pencil, onClick: () => handleOpenEdit(produit) },
                                    { label: 'Archiver', icon: Archive, destructive: true, onClick: () => handleArchive(produit.id) },
                                  ]
                                : [{ label: 'Modifier le prix de gros', icon: Pencil, onClick: () => handleOpenEditPrixGros(produit) }]
                            }
                          />
                        </TableCell>
                      )}
                      </TableRow>
                    ))
                  )}
                  <TableRow className="h-20 hover:bg-transparent border-0">
                    <TableCell colSpan={canEdit ? 6 : 5} className="border-0 p-0"></TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <ProduitFormModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSubmit={handleSubmit}
        produitToEdit={editingProduit}
      />
      
      <PrixGrosFormModal
        isOpen={isPrixGrosModalOpen}
        onClose={() => setIsPrixGrosModalOpen(false)}
        onSubmit={handleSubmitPrixGros}
        produit={editingPrixGros}
      />
    </div>
  );
}