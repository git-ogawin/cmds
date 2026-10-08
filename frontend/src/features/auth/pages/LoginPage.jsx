import { useState } from 'react';
import {
  useNavigate,
  useLocation,
  Link,
} from 'react-router-dom';

import { useAuth } from '@/auth/useAuth';
import { ApiError } from '@/api/client';
import { getHomeRoute } from '@/auth/roles';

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
  Eye,
  EyeOff,
  LockKeyhole,
} from 'lucide-react';

export function LoginPage() {
  const { login } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] =
    useState('');

  const [password, setPassword] =
    useState('');

  const [showPassword, setShowPassword] =
    useState(false);

  const [error, setError] =
    useState(null);

  const [submitting, setSubmitting] =
    useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    setError(null);

    const emailNormalise =
      email.trim().toLowerCase();

    if (!emailNormalise) {
      setError(
        'Veuillez saisir votre adresse e-mail.'
      );
      return;
    }

    if (!password) {
      setError(
        'Veuillez saisir votre mot de passe.'
      );
      return;
    }

    setSubmitting(true);

    try {
      const me = await login(
        emailNormalise,
        password
      );

      const redirectTo =
       
        getHomeRoute(me.roles) ||
         location.state?.from?.pathname ;

      navigate(
        redirectTo,
        {
          replace: true,
        }
      );
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.status === 401
      ) {
        setError(
          err.message ||
            'Identifiants invalides.'
        );
      } else {
        setError(
          err?.message ||
            'Erreur de connexion, réessayez.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 px-3 py-8 dark:bg-gray-900 sm:px-4">
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center">
        <Card className="w-full max-w-md shadow-xl">
          <CardHeader className="space-y-3 text-center">
            <div className="flex items-center justify-center gap-2">
              <img
                src="/images/logo.png"
                alt="Logo CMDS"
                className="h-9 w-auto"
              />
            </div>

            <CardTitle className="text-2xl font-extrabold">
              Connexion à CMDS Sarl
            </CardTitle>

            <CardDescription>
              Entrez vos identifiants pour accéder à votre espace.
            </CardDescription>
          </CardHeader>

          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-5">
              {error && (
                <div className="flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* EMAIL */}
              <div className="space-y-2">
                <label
                  htmlFor="email"
                  className="text-sm font-semibold"
                >
                  Adresse e-mail
                </label>

                <Input
                  id="email"
                  type="email"
                  placeholder="nom@entreprise.com"
                  value={email}
                  onChange={(event) =>
                    setEmail(
                      event.target.value
                    )
                  }
                  autoComplete="username"
                  autoFocus
                  required
                  className="h-11"
                />
              </div>

              {/* PASSWORD */}
              <div className="space-y-2">
                <label
                  htmlFor="password"
                  className="text-sm font-semibold"
                >
                  Mot de passe
                </label>

                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                  <Input
                    id="password"
                    type={
                      showPassword
                        ? 'text'
                        : 'password'
                    }
                    placeholder="Votre mot de passe"
                    value={password}
                    onChange={(event) =>
                      setPassword(
                        event.target.value
                      )
                    }
                    autoComplete="current-password"
                    required
                    className="h-11 pl-10 pr-11"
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
              </div>
            </CardContent>

            <CardFooter className="flex flex-col gap-3">
              <Button
                type="submit"
                className="h-12 w-full text-base font-semibold shadow-lg transition-all hover:shadow-xl active:scale-[0.98]"
                disabled={
                  submitting ||
                  !email.trim() ||
                  !password
                }
              >
                {submitting
                  ? 'Connexion en cours...'
                  : 'Se connecter'}
              </Button>

              <div className="text-center">
                <Link
                  to="/mot-de-passe-oublie"
                  className="text-sm text-primary hover:underline"
                >
                  Mot de passe oublié ?
                </Link>
              </div>

              <p className="text-center text-xs text-muted-foreground">
                Application réservée au personnel autorisé.
              </p>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}