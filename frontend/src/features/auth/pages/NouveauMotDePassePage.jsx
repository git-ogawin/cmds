import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { motDePasseApi } from '@/api/motDePasse';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from '@/components/ui/card';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import {
  AlertCircle,
  CheckCircle,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
  XCircle,
} from 'lucide-react';

function verifierMotDePasse(password) {
  return {
    longueur: password.length >= 12,
    majuscule: /[A-Z]/.test(password),
    minuscule: /[a-z]/.test(password),
    chiffre: /\d/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
    espace: !/\s/.test(password),
  };
}

function Exigence({
  valide,
  children,
}) {
  return (
    <div
      className={`flex items-center gap-2 text-sm ${
        valide
          ? 'text-success'
          : 'text-muted-foreground'
      }`}
    >
      {valide ? (
        <CheckCircle className="h-4 w-4 shrink-0" />
      ) : (
        <XCircle className="h-4 w-4 shrink-0" />
      )}

      <span>{children}</span>
    </div>
  );
}

export function NouveauMotDePassePage() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirm, setShowConfirm] =
    useState(false);

  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] =
    useState(false);

  const exigences = useMemo(
    () => verifierMotDePasse(password),
    [password]
  );

  const motDePasseValide =
    exigences.longueur &&
    exigences.majuscule &&
    exigences.minuscule &&
    exigences.chiffre &&
    exigences.special &&
    exigences.espace;

  const confirmationValide =
    confirm.length > 0 &&
    password === confirm;

  const formulaireValide =
    Boolean(token) &&
    motDePasseValide &&
    confirmationValide;

  async function handleSubmit(event) {
    event.preventDefault();

    setError(null);

    if (!token) {
      setError(
        'Lien de réinitialisation invalide.'
      );
      return;
    }

    if (!motDePasseValide) {
      setError(
        'Le mot de passe ne respecte pas les exigences de sécurité.'
      );
      return;
    }

    if (password !== confirm) {
      setError(
        'Les mots de passe ne correspondent pas.'
      );
      return;
    }

    setSubmitting(true);

    try {
      await motDePasseApi.reinitialiser(
        token,
        password
      );

      setSuccess(true);

      window.setTimeout(() => {
        navigate('/login', {
          replace: true,
        });
      }, 2500);
    } catch (err) {
      setError(
        err?.message ||
          'Lien invalide, expiré ou déjà utilisé.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 px-3 py-8 sm:px-4">
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center">
        <Card className="w-full max-w-md shadow-xl">
          <CardHeader className="space-y-3 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <LockKeyhole className="h-6 w-6" />
            </div>

            <CardTitle className="text-xl font-extrabold sm:text-2xl">
              Choisir un nouveau mot de passe
            </CardTitle>

            <CardDescription className="text-sm">
              Sécurisez votre compte avec un mot de passe
              suffisamment robuste.
            </CardDescription>
          </CardHeader>

          {success ? (
            <CardContent>
              <div className="flex flex-col items-center py-8 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success/10">
                  <CheckCircle className="h-9 w-9 text-success" />
                </div>

                <h3 className="font-bold text-lg">
                  Mot de passe mis à jour
                </h3>

                <p className="mt-2 text-sm text-muted-foreground">
                  Votre mot de passe a été modifié avec succès.
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  Redirection vers la connexion...
                </p>
              </div>
            </CardContent>
          ) : (
            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-5">
                {error && (
                  <div className="flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {/* NOUVEAU MOT DE PASSE */}
                <div className="space-y-2">
                  <label
                    htmlFor="password"
                    className="text-sm font-semibold"
                  >
                    Nouveau mot de passe
                  </label>

                  <div className="relative">
                    <Input
                      id="password"
                      type={
                        showPassword
                          ? 'text'
                          : 'password'
                      }
                      value={password}
                      onChange={(event) => {
                        setPassword(
                          event.target.value
                        );
                        if (error) {
                          setError(null);
                        }
                      }}
                      required
                      autoComplete="new-password"
                      className="h-11 pr-11"
                      aria-describedby="password-rules"
                    />

                    <button
                      type="button"
                      aria-label={
                        showPassword
                          ? 'Masquer le mot de passe'
                          : 'Afficher le mot de passe'
                      }
                      onClick={() =>
                        setShowPassword(
                          (value) => !value
                        )
                      }
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  {/* RÈGLES */}
                  <div
                    id="password-rules"
                    className="rounded-xl border bg-muted/30 p-3 space-y-2"
                  >
                    <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
                      <ShieldCheck className="h-4 w-4 text-primary" />
                      Exigences de sécurité
                    </div>

                    <Exigence
                      valide={exigences.longueur}
                    >
                      Au moins 12 caractères
                    </Exigence>

                    <Exigence
                      valide={exigences.majuscule}
                    >
                      Au moins une lettre majuscule
                    </Exigence>

                    <Exigence
                      valide={exigences.minuscule}
                    >
                      Au moins une lettre minuscule
                    </Exigence>

                    <Exigence
                      valide={exigences.chiffre}
                    >
                      Au moins un chiffre
                    </Exigence>

                    <Exigence
                      valide={exigences.special}
                    >
                      Au moins un caractère spécial
                    </Exigence>

                    <Exigence
                      valide={exigences.espace}
                    >
                      Aucun espace
                    </Exigence>
                  </div>
                </div>

                {/* CONFIRMATION */}
                <div className="space-y-2">
                  <label
                    htmlFor="confirm"
                    className="text-sm font-semibold"
                  >
                    Confirmer le mot de passe
                  </label>

                  <div className="relative">
                    <Input
                      id="confirm"
                      type={
                        showConfirm
                          ? 'text'
                          : 'password'
                      }
                      value={confirm}
                      onChange={(event) => {
                        setConfirm(
                          event.target.value
                        );

                        if (error) {
                          setError(null);
                        }
                      }}
                      required
                      autoComplete="new-password"
                      className={`h-11 pr-11 ${
                        confirm
                          ? password === confirm
                            ? 'border-success focus-visible:ring-success/20'
                            : 'border-destructive focus-visible:ring-destructive/20'
                          : ''
                      }`}
                    />

                    <button
                      type="button"
                      aria-label={
                        showConfirm
                          ? 'Masquer la confirmation'
                          : 'Afficher la confirmation'
                      }
                      onClick={() =>
                        setShowConfirm(
                          (value) => !value
                        )
                      }
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      {showConfirm ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  {confirm.length > 0 && (
                    <p
                      className={`text-xs ${
                        password === confirm
                          ? 'text-success'
                          : 'text-destructive'
                      }`}
                    >
                      {password === confirm
                        ? 'Les mots de passe correspondent.'
                        : 'Les mots de passe ne correspondent pas.'}
                    </p>
                  )}
                </div>
              </CardContent>

              <CardFooter className="flex flex-col gap-3">
                <Button
                  type="submit"
                  className="h-12 w-full text-base font-semibold shadow-lg transition-all hover:shadow-xl active:scale-[0.98]"
                  disabled={
                    submitting ||
                    !formulaireValide
                  }
                >
                  {submitting
                    ? 'Enregistrement...'
                    : 'Enregistrer le nouveau mot de passe'}
                </Button>

                <p className="text-center text-xs text-muted-foreground">
                  Utilisez un mot de passe unique que vous
                  n'utilisez pas sur un autre service.
                </p>
              </CardFooter>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}