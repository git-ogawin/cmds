import { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useMagasins } from '@/features/magasins/hooks/useMagasins';
import { utilisateursApi } from '@/api/utilisateurs';
import { useAuth } from '@/auth/useAuth';
import { AlertCircle, Loader2 } from 'lucide-react';

const ROLES_OPTIONS = [
  { value: 'ROLE_ADMIN', label: 'Administrateur' },
  { value: 'ROLE_GERANT', label: 'Gérant de magasin' },
  { value: 'ROLE_CAISSIER', label: 'Caissier' },
  { value: 'ROLE_VENDEUR', label: 'Vendeur' },
  { value: 'ROLE_CHAUFFEUR', label: 'Chauffeur' },
  { value: 'ROLE_COMPTABLE', label: 'Comptable' },
];
const ROLES_AVEC_MAGASIN = ['ROLE_GERANT', 'ROLE_CAISSIER', 'ROLE_VENDEUR'];
const FORM_VIDE = { prenom: '', nom: '', email: '', telephone: '', role: '', magasinId: '' };

export function UserFormModal({ open, onOpenChange, onCree }) {
  const { token } = useAuth();
  const { magasins } = useMagasins();
  const [form, setForm] = useState(FORM_VIDE);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const magasinRequis = useMemo(() => ROLES_AVEC_MAGASIN.includes(form.role), [form.role]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    if (magasinRequis && !form.magasinId) return setError('Un magasin est obligatoire pour ce rôle.');

    setSubmitting(true);
    try {
      const cree = await utilisateursApi.create({
        prenom: form.prenom, nom: form.nom, email: form.email, telephone: form.telephone || null,
        roles: [form.role], magasinId: magasinRequis ? form.magasinId : null,
      }, token);
      onCree?.(cree);
      setForm(FORM_VIDE);
      onOpenChange(false);
    } catch (err) {
      setError(err.message || "Erreur lors de la création.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nouvel utilisateur</DialogTitle>
          <DialogDescription>Un mot de passe temporaire sera généré et envoyé par email.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-md flex items-center gap-2 border border-destructive/20"><AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}</div>}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><label className="text-sm font-medium">Prénom</label><Input value={form.prenom} onChange={(e) => setForm({ ...form, prenom: e.target.value })} required /></div>
            <div className="space-y-2"><label className="text-sm font-medium">Nom</label><Input value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} required /></div>
          </div>
          <div className="space-y-2"><label className="text-sm font-medium">Email</label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
          <div className="space-y-2"><label className="text-sm font-medium">Téléphone (optionnel)</label><Input value={form.telephone} onChange={(e) => setForm({ ...form, telephone: e.target.value })} placeholder="0123456789" /></div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Rôle</label>
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value, magasinId: '' })} required className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm shadow-sm">
              <option value="" disabled>Sélectionner...</option>
              {ROLES_OPTIONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </div>
          {magasinRequis && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Magasin</label>
              <select value={form.magasinId} onChange={(e) => setForm({ ...form, magasinId: e.target.value })} required className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm shadow-sm">
                <option value="" disabled>Sélectionner...</option>
                {magasins.map((m) => <option key={m.id} value={m.id}>{m.nom}</option>)}
              </select>
            </div>
          )}
          <DialogFooter>
            <Button type="submit" disabled={submitting}>{submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}Créer et envoyer les identifiants</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}