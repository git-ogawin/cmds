import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';

export function ProduitFormModal({ isOpen, onClose, onSubmit, produitToEdit }) {
  const isEdit = !!produitToEdit;

  const [formData, setFormData] = useState({
    nom: '',
    categorie: '',
    temperatureConservation: '',
    uniteGros: 'Carton',
    uniteDetail: 'Pièce',
    equivalence: '1',
    prixAchat: '',
    prixVenteGros: '',
    prixVenteDetail: '',
  });

  useEffect(() => {
    if (isOpen) {
      setFormData({
        nom: produitToEdit?.nom || '',
        categorie: produitToEdit?.categorie || '',
        temperatureConservation: produitToEdit?.temperatureConservation || '',
        uniteGros: produitToEdit?.uniteGros || 'Carton',
        uniteDetail: produitToEdit?.uniteDetail || 'Pièce',
        equivalence: produitToEdit?.equivalence || '1',
        prixAchat: produitToEdit?.prixAchat || '',
        prixVenteGros: produitToEdit?.prixVenteGros || '',
        prixVenteDetail: produitToEdit?.prixVenteDetail || '',
      });
    }
  }, [isOpen, produitToEdit]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      ...formData,
      equivalence: parseInt(formData.equivalence) || 1,
      prixAchat: parseFloat(formData.prixAchat) || 0,
      prixVenteGros: parseFloat(formData.prixVenteGros) || 0,
      prixVenteDetail: parseFloat(formData.prixVenteDetail) || 0,
      temperatureConservation: parseFloat(formData.temperatureConservation) || 0,
    };
    onSubmit(payload);
  };

  // Style pour les selects natifs
  const selectClass = "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[550px]">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Modifier le produit' : 'Ajouter un produit'}</DialogTitle>
          <DialogDescription>
            Renseignez les informations, les unités de mesure et les prix en FCFA.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4 py-4 max-h-[75vh] overflow-y-auto pr-2">
          
          {/* Identité */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Nom du produit</label>
            <Input name="nom" value={formData.nom} onChange={handleChange} required placeholder="Ex: Dos de cabillaud" />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Catégorie</label>
              <Input name="categorie" value={formData.categorie} onChange={handleChange} required placeholder="Ex: Poisson" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Température (°C)</label>
              <Input name="temperatureConservation" type="number" value={formData.temperatureConservation} onChange={handleChange} placeholder="Ex: -18" />
            </div>
          </div>

          <Separator />

          {/* Gestion des Unités */}
          <div>
            <h3 className="text-sm font-semibold mb-2 text-muted-foreground">Gestion des Unités (Gros vs Détail)</h3>
            <div className="grid grid-cols-3 gap-4 items-end">
              <div className="space-y-2">
                <label className="text-xs font-medium">Unité Achat/Gros</label>
                <select name="uniteGros" value={formData.uniteGros} onChange={handleChange} className={selectClass}>
                  <option value="Carton">Carton</option>
                  <option value="Sac">Sac</option>
                  <option value="Kg">Kg</option>
                  <option value="Barquette">Barquette</option>
                </select>
              </div>
              <div className="text-center pb-2">
                <span className="text-sm font-bold">=</span>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium">Unité Détail</label>
                <select name="uniteDetail" value={formData.uniteDetail} onChange={handleChange} className={selectClass}>
                  <option value="Pièce">Pièce</option>
                  <option value="Kg">Kg</option>
                  <option value="Sachet">Sachet</option>
                  <option value="Portion">Portion</option>
                </select>
              </div>
            </div>
            <div className="mt-2">
              <label className="text-xs font-medium">Équivalence (Quantité de détail dans 1 unité de gros)</label>
              <Input name="equivalence" type="number" min="1" value={formData.equivalence} onChange={handleChange} required placeholder="Ex: 12" />
            </div>
          </div>

          <Separator />

          {/* Prix (FCFA) */}
          <div>
            <h3 className="text-sm font-semibold mb-2 text-muted-foreground">Tarification (FCFA)</h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-medium">Prix Achat (1 {formData.uniteGros})</label>
                <Input name="prixAchat" type="number" step="any" value={formData.prixAchat} onChange={handleChange} required />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium">Prix Vente Gros (1 {formData.uniteGros})</label>
                <Input name="prixVenteGros" type="number" step="any" value={formData.prixVenteGros} onChange={handleChange} required />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium">Prix Vente Détail (1 {formData.uniteDetail})</label>
                <Input name="prixVenteDetail" type="number" step="any" value={formData.prixVenteDetail} onChange={handleChange} required />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
            <Button type="submit">{isEdit ? 'Enregistrer' : 'Créer'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}