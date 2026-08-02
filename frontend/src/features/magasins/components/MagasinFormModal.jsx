import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function MagasinFormModal({ isOpen, onClose, onSubmit, magasinToEdit }) {
  const isEdit = !!magasinToEdit;

  const [formData, setFormData] = useState({
    nom: magasinToEdit?.nom || '',
    adresse: magasinToEdit?.adresse || '',
    type: magasinToEdit?.type || 'point_de_vente',
    responsable: magasinToEdit?.responsable || '',
    telephone: magasinToEdit?.telephone || '',
  });
  useEffect(() => {
    if (isOpen) {
      setFormData({
        nom: magasinToEdit?.nom || '',
        adresse: magasinToEdit?.adresse || '',
        type: magasinToEdit?.type || 'point_de_vente',
        responsable: magasinToEdit?.responsable || '',
        telephone: magasinToEdit?.telephone || '',
      });
    }
  }, [isOpen, magasinToEdit]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Modifier le magasin' : 'Ajouter un magasin'}</DialogTitle>
          <DialogDescription>
            {isEdit ? 'Mettez à jour les informations du magasin.' : 'Renseignez les informations du nouveau point de vente ou entrepôt.'}
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="space-y-2">
            <label htmlFor="nom" className="text-sm font-medium">Nom du magasin</label>
            <Input id="nom" name="nom" value={formData.nom} onChange={handleChange} required />
          </div>
          
          <div className="space-y-2">
            <label htmlFor="adresse" className="text-sm font-medium">Adresse</label>
            <Input id="adresse" name="adresse" value={formData.adresse} onChange={handleChange} required />
          </div>
          
          <div className="space-y-2">
            <label htmlFor="type" className="text-sm font-medium">Type de magasin</label>
            {/* Select natif stylé Tailwind pour éviter l'installation d'un nouveau package */}
            <select 
              id="type" 
              name="type" 
              value={formData.type} 
              onChange={handleChange}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="point_de_vente">Point de vente</option>
              <option value="entrepot_central">Entrepôt central</option>
            </select>
          </div>
          
          <div className="space-y-2">
            <label htmlFor="responsable" className="text-sm font-medium">Responsable (Optionnel)</label>
            <Input id="responsable" name="responsable" value={formData.responsable} onChange={handleChange} />
          </div>
        <div className="space-y-2">
          <label htmlFor="telephone" className="text-sm font-medium">Téléphone du magasin</label>
          <Input 
            id="telephone" 
            name="telephone" 
            type="tel" 
            pattern="01[0-9]{8}" 
            maxLength="10"
            value={formData.telephone} 
            onChange={handleChange} 
            placeholder="Ex: 0191020304" 
          />
          <p className="text-xs text-muted-foreground">Format: 10 chiffres commençant par 01.</p>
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