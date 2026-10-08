import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, AlertCircle } from 'lucide-react';

export function PrixGrosFormModal({ isOpen, onClose, onSubmit, produit }) {
  const [prixVenteGros, setPrixVenteGros] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setPrixVenteGros(produit?.prixVenteGros || '');
      setError(null);
    }
  }, [isOpen, produit]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    const valeur = parseFloat(prixVenteGros);
    if (isNaN(valeur) || valeur < 0) return setError('Prix invalide.');
    setSubmitting(true);
    try {
      await onSubmit(String(valeur));
    } catch (err) {
      setError(err.message || 'Erreur lors de la mise à jour.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Prix de gros — {produit?.nom}</DialogTitle>
          <DialogDescription>Ce changement réinitialise le prix de gros personnalisé de tous les magasins.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-md flex items-center gap-2 border border-destructive/20"><AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}</div>}
          <div className="space-y-2">
            <label className="text-sm font-medium">Prix vente gros (1 {produit?.uniteGros})</label>
            <Input type="number" step="any" value={prixVenteGros} onChange={(e) => setPrixVenteGros(e.target.value)} required autoFocus />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Annuler</Button>
            <Button type="submit" disabled={submitting}>{submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}Enregistrer</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}