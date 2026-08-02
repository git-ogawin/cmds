import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/auth/useAuth';
import { updateMe } from '@/api/auth';
import { AlertCircle, Loader2 } from 'lucide-react';

export default function ProfilEditModal({ open, onOpenChange }) {
  const { user, token, updateUser } = useAuth();
  const [form, setForm] = useState({ prenom: '', nom: '', email: '', telephone: '' });
  const [error, setError] = useState(null);
   const [telError, setTelError] = useState(''); 
  const [submitting, setSubmitting] = useState(false);

 // On initialise le formulaire quand le user est dispo ou que la modale s'ouvre
  useEffect(() => {
    if (open && user) {
      setForm({ prenom: user.prenom, nom: user.nom, email: user.email, telephone: user.telephone });
      setTelError('');
      setError(null);
    }
  }, [open, user]);

  const validatePhone = (phone) => {
    if (!phone) return true; // optionnel
    return /^01\d{8}$/.test(phone);
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!validatePhone(form.telephone)) {
      setTelError('Format invalide — 10 chiffres commençant par 01.');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await updateMe(token, form);
      updateUser(updated);
      onOpenChange(false);
    } catch (err) {
      setError(err.message || 'Impossible de mettre à jour le profil.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Mon profil</DialogTitle>
          <DialogDescription>Modifiez vos informations personnelles.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          {error && (
            <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-md flex items-center gap-2 border border-destructive/20">
              <AlertCircle className="w-4 h-4" /> {error}
            </div>
          )}
          <div className="space-y-2">
            <label className="text-sm font-medium">Prénom</label>
            <Input value={form.prenom} onChange={(e) => setForm({ ...form, prenom: e.target.value })} required />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Nom</label>
            <Input value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} required />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Email</label>
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Tel</label>
            <Input
              type="tel"
              value={form.telephone}
              onChange={(e) => {
                const v = e.target.value;
                setForm({ ...form, telephone: v });
                if (!v) {
                  setTelError('');
                } else if (!validatePhone(v)) {
                  setTelError('Format invalide — 10 chiffres commençant par 01.');
                } else {
                  setTelError('');
                }
              }}
              pattern="01[0-9]{8}"
              maxLength={10}
              aria-invalid={!!telError}
              required
            />
            <p className="text-xs text-muted-foreground">Format: 10 chiffres commençant par 01.</p>
            {telError && <p className="text-xs text-destructive mt-1">{telError}</p>}
          </div>
          <DialogFooter>
            <Button type="submit" disabled={submitting}>
              {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Enregistrer
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
// ...existing code...