import { useState, useMemo, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useMagasins } from '@/features/magasins/hooks/useMagasins';
import { utilisateursApi } from '@/api/utilisateurs';
import { useAuth } from '@/auth/useAuth';
import { AlertCircle, Loader2 } from 'lucide-react';
import { UserHistoryModal } from '../components/UserHistoryModal';

const ROLES_OPTIONS = [
  { value: 'ROLE_GERANT', label: 'Gérant de magasin' },
  { value: 'ROLE_CAISSIER', label: 'Caissier' },
  { value: 'ROLE_VENDEUR', label: 'Vendeur' },
  { value: 'ROLE_CHAUFFEUR', label: 'Chauffeur' },
  { value: 'ROLE_COMPTABLE', label: 'Comptable' },
];

const ROLES_AVEC_MAGASIN = [
  'ROLE_GERANT',
  'ROLE_CAISSIER',
  'ROLE_VENDEUR',
];

const FORM_VIDE = {
  prenom: '',
  nom: '',
  email: '',
  telephone: '',
  role: '',
  magasinId: '',
};

export function UserFormModal({
  open,
  onOpenChange,
  onCree,
  onModifie,
  utilisateur = null,
}) {
  const { token } = useAuth();
  const { magasins } = useMagasins();

  const [form, setForm] = useState(FORM_VIDE);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const modeModification = Boolean(utilisateur);

  useEffect(() => {
    if (!open) return;

    if (utilisateur) {
      setForm({
        prenom: utilisateur.prenom ?? '',
        nom: utilisateur.nom ?? '',
        email: utilisateur.email ?? '',
        telephone: utilisateur.telephone ?? '',
        role: utilisateur.roles?.[0] ?? '',
        magasinId: utilisateur.magasin?.id ?? '',
      });
    } else {
      setForm(FORM_VIDE);
    }

    setError(null);
  }, [open, utilisateur]);

  const magasinRequis = useMemo(
    () => ROLES_AVEC_MAGASIN.includes(form.role),
    [form.role]
  );

  const rolesDisponibles = useMemo(() => {
    // Conserver le rôle ADMIN lorsqu'on modifie
    // un compte administrateur existant.
    if (
      modeModification &&
      utilisateur?.roles?.includes('ROLE_ADMIN')
    ) {
      return [
        { value: 'ROLE_ADMIN', label: 'Administrateur' },
        ...ROLES_OPTIONS,
      ];
    }

    return ROLES_OPTIONS;
  }, [modeModification, utilisateur]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    if (magasinRequis && !form.magasinId) {
      setError('Un magasin est obligatoire pour ce rôle.');
      return;
    }

    setSubmitting(true);

    const payload = {
      prenom: form.prenom.trim(),
      nom: form.nom.trim(),
      email: form.email.trim(),
      telephone: form.telephone.trim() || null,
      roles: [form.role],
      magasinId: magasinRequis ? form.magasinId : null,
    };

    try {
      if (modeModification) {
        const modifie = await utilisateursApi.update(
          utilisateur.id,
          payload,
          token
        );

        onModifie?.(modifie);
      } else {
        const cree = await utilisateursApi.create(payload, token);
        onCree?.(cree);
      }

      onOpenChange(false);
    } catch (err) {
      setError(
        err.message ||
          `Erreur lors de ${
            modeModification ? 'la modification' : 'la création'
          }.`
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {modeModification
              ? 'Modifier un utilisateur'
              : 'Nouvel utilisateur'}
          </DialogTitle>

          <DialogDescription>
            {modeModification
              ? 'Modifiez les informations et l’affectation de cet employé.'
              : 'Un mot de passe temporaire sera généré et envoyé par email.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-md border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Prénom</label>
              <Input
                value={form.prenom}
                onChange={(e) =>
                  setForm({ ...form, prenom: e.target.value })
                }
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Nom</label>
              <Input
                value={form.nom}
                onChange={(e) =>
                  setForm({ ...form, nom: e.target.value })
                }
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Email</label>
            <Input
              type="email"
              value={form.email}
              onChange={(e) =>
                setForm({ ...form, email: e.target.value })
              }
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              Téléphone (optionnel)
            </label>
            <Input
              value={form.telephone}
              onChange={(e) =>
                setForm({ ...form, telephone: e.target.value })
              }
              placeholder="0123456789"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Rôle</label>
            <select
              value={form.role}
              onChange={(e) =>
                setForm({
                  ...form,
                  role: e.target.value,
                  magasinId: '',
                })
              }
              required
              className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm shadow-sm"
            >
              <option value="" disabled>
                Sélectionner...
              </option>

              {rolesDisponibles.map((role) => (
                <option key={role.value} value={role.value}>
                  {role.label}
                </option>
              ))}
            </select>
          </div>

          {magasinRequis && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Magasin</label>
              <select
                value={form.magasinId}
                onChange={(e) =>
                  setForm({ ...form, magasinId: e.target.value })
                }
                required
                className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm shadow-sm"
              >
                <option value="" disabled>
                  Sélectionner...
                </option>

                {magasins.map((magasin) => (
                  <option key={magasin.id} value={magasin.id}>
                    {magasin.nom}
                  </option>
                ))}
              </select>
            </div>
          )}

          <DialogFooter>
            <Button type="submit" disabled={submitting}>
              {submitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}

              {modeModification
                ? 'Enregistrer les modifications'
                : 'Créer et envoyer les identifiants'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}