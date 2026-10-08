import {
  useEffect,
  useState,
} from 'react';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';

import {
  Button,
} from '@/components/ui/button';

import {
  Input,
} from '@/components/ui/input';

import {
  useAuth,
} from '@/auth/useAuth';

import {
  updateMe,
} from '@/api/auth';

import {
  AlertCircle,
  Loader2,
  User,
} from 'lucide-react';

export default function ProfilEditModal({
  open,
  onOpenChange,
}) {
  const {
    user,
    token,
    updateUser,
  } = useAuth();

  const [form, setForm] =
    useState({
      prenom: '',
      nom: '',
      email: '',
      telephone: '',
    });

  const [error, setError] =
    useState(null);

  const [telError, setTelError] =
    useState('');

  const [submitting, setSubmitting] =
    useState(false);

  /*
   * =========================================================
   * INITIALISATION
   * =========================================================
   */

  useEffect(() => {
    if (!open || !user) {
      return;
    }

    setForm({
      prenom:
        user.prenom ?? '',

      nom:
        user.nom ?? '',

      email:
        user.email ?? '',

      telephone:
        user.telephone ?? '',
    });

    setError(null);
    setTelError('');
  }, [open, user]);

  /*
   * =========================================================
   * TELEPHONE
   * =========================================================
   */

  const validatePhone = (
    phone
  ) => {
    if (!phone) {
      return true;
    }

    return /^01\d{8}$/.test(
      phone
    );
  };

  /*
   * =========================================================
   * CHANGEMENT
   * =========================================================
   */

  const handleChange = (
    field,
    value
  ) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));

    setError(null);

    if (
      field === 'telephone'
    ) {
      if (!value) {
        setTelError('');
      } else if (
        !validatePhone(value)
      ) {
        setTelError(
          'Format invalide : 10 chiffres commençant par 01.'
        );
      } else {
        setTelError('');
      }
    }
  };

  /*
   * =========================================================
   * SUBMIT
   * =========================================================
   */

  async function handleSubmit(
    event
  ) {
    event.preventDefault();

    setError(null);

    const prenom =
      form.prenom.trim();

    const nom =
      form.nom.trim();

    const email =
      form.email.trim();

    const telephone =
      form.telephone.trim();

    if (!prenom) {
      setError(
        'Le prénom est obligatoire.'
      );
      return;
    }

    if (!nom) {
      setError(
        'Le nom est obligatoire.'
      );
      return;
    }

    if (!email) {
      setError(
        'L’adresse email est obligatoire.'
      );
      return;
    }

    if (
      telephone &&
      !validatePhone(telephone)
    ) {
      setTelError(
        'Format invalide : 10 chiffres commençant par 01.'
      );
      return;
    }

    setSubmitting(true);

    try {
      const updated =
        await updateMe(
          token,
          {
            prenom,
            nom,
            email,
            telephone,
          }
        );

      updateUser(updated);

      onOpenChange(false);
    } catch (err) {
      setError(
        err?.message ||
          'Impossible de mettre à jour le profil.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={
        submitting
          ? undefined
          : onOpenChange
      }
    >

      <DialogContent
        className="
          w-[calc(100%-1rem)]
          max-h-[90vh]
          overflow-y-auto
          rounded-2xl
          p-4
          sm:max-w-lg
          sm:p-6
        "
      >

        <DialogHeader>

          <div className="
            mb-2
            flex
            items-center
            gap-3
          ">

            <div className="
              flex h-10 w-10
              shrink-0
              items-center
              justify-center
              rounded-xl
              bg-primary/10
              text-primary
            ">
              <User className="h-5 w-5" />
            </div>

            <div>
              <DialogTitle>
                Mon profil
              </DialogTitle>

              <DialogDescription>
                Modifiez vos informations personnelles.
              </DialogDescription>
            </div>

          </div>

        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 py-3"
        >

          {error && (
            <div className="
              flex items-start
              gap-2
              rounded-xl
              border
              border-destructive/20
              bg-destructive/10
              p-3
              text-sm
              text-destructive
            ">
              <AlertCircle className="
                mt-0.5
                h-4 w-4
                shrink-0
              " />

              <span>
                {error}
              </span>

            </div>
          )}

          {/* PRENOM */}

          <div className="space-y-2">

            <label
              htmlFor="profil-prenom"
              className="text-sm font-medium"
            >
              Prénom
            </label>

            <Input
              id="profil-prenom"
              value={form.prenom}
              onChange={(event) =>
                handleChange(
                  'prenom',
                  event.target.value
                )
              }
              autoComplete="given-name"
              required
              disabled={submitting}
              className="h-11 rounded-xl"
            />

          </div>

          {/* NOM */}

          <div className="space-y-2">

            <label
              htmlFor="profil-nom"
              className="text-sm font-medium"
            >
              Nom
            </label>

            <Input
              id="profil-nom"
              value={form.nom}
              onChange={(event) =>
                handleChange(
                  'nom',
                  event.target.value
                )
              }
              autoComplete="family-name"
              required
              disabled={submitting}
              className="h-11 rounded-xl"
            />

          </div>

          {/* EMAIL */}

          <div className="space-y-2">

            <label
              htmlFor="profil-email"
              className="text-sm font-medium"
            >
              Adresse email
            </label>

            <Input
              id="profil-email"
              type="email"
              value={form.email}
              onChange={(event) =>
                handleChange(
                  'email',
                  event.target.value
                )
              }
              autoComplete="email"
              required
              disabled={submitting}
              className="h-11 rounded-xl"
            />

          </div>

          {/* TELEPHONE */}

          <div className="space-y-2">

            <label
              htmlFor="profil-telephone"
              className="text-sm font-medium"
            >
              Téléphone
            </label>

            <Input
              id="profil-telephone"
              type="tel"
              inputMode="numeric"
              value={form.telephone}
              onChange={(event) => {

                const value =
                  event.target.value
                    .replace(/\D/g, '')
                    .slice(0, 10);

                handleChange(
                  'telephone',
                  value
                );

              }}
              pattern="01[0-9]{8}"
              maxLength={10}
              autoComplete="tel"
              disabled={submitting}
              aria-invalid={
                Boolean(telError)
              }
              className="h-11 rounded-xl"
            />

            <p className="text-xs text-muted-foreground">
              Format : 10 chiffres commençant par 01.
            </p>

            {telError && (
              <p className="text-xs text-destructive">
                {telError}
              </p>
            )}

          </div>

          {/* ACTIONS */}

          <DialogFooter
            className="
              flex-col-reverse
              gap-2
              pt-3
              sm:flex-row
              sm:justify-end
            "
          >

            <Button
              type="button"
              variant="outline"
              onClick={() =>
                onOpenChange(false)
              }
              disabled={submitting}
              className="w-full sm:w-auto"
            >
              Annuler
            </Button>

            <Button
              type="submit"
              disabled={
                submitting ||
                Boolean(telError)
              }
              className="w-full sm:w-auto"
            >

              {submitting && (
                <Loader2 className="
                  mr-2
                  h-4 w-4
                  animate-spin
                " />
              )}

              {submitting
                ? 'Enregistrement...'
                : 'Enregistrer'}
            </Button>

          </DialogFooter>

        </form>

      </DialogContent>

    </Dialog>
  );
}