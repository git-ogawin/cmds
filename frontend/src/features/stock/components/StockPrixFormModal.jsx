import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function StockPrixFormModal({ isOpen, onClose, onSubmit, stockToEdit }) {
  const [formData, setFormData] = useState({
    prixVenteDetail: '',
    prixVenteGros: '',
  });

  useEffect(() => {
    if (isOpen && stockToEdit) {
      setFormData({
        prixVenteDetail: stockToEdit.prixVenteDetail || '',
        prixVenteGros: stockToEdit.prixVenteGros || '',
      });
    }
  }, [isOpen, stockToEdit]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Modifier les prix - {stockToEdit?.produit?.nom}</DialogTitle>
          <DialogDescription>
            Ces prix s'appliquent uniquement à votre magasin. Laissez vide pour utiliser le prix par défaut du catalogue.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Prix Vente Détail (en F)</label>
            <Input 
              type="number" 
              step="any" 
              value={formData.prixVenteDetail} 
              onChange={(e) => setFormData({...formData, prixVenteDetail: e.target.value})} 
              placeholder={`Défaut: ${stockToEdit?.produit?.prixVenteDetail || ''}`}
            />
          </div>
          
          <div className="space-y-2">
            <label className="text-sm font-medium">Prix Vente Gros (en F)</label>
            <Input 
              type="number" 
              step="any" 
              value={formData.prixVenteGros} 
              onChange={(e) => setFormData({...formData, prixVenteGros: e.target.value})} 
              placeholder={`Défaut: ${stockToEdit?.produit?.prixVenteGros || ''}`}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
            <Button type="submit">Enregistrer</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}