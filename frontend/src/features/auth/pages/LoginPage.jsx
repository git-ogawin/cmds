
import { useState, useEffect } from 'react';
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
  Mail,
  ArrowLeft,
} from 'lucide-react';

export function LoginPage() {
  const {
    login,
    verifyLogin,
    resendLoginCode,
  } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');

  const [challengeToken, setChallengeToken] = useState(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  const verificationActive = Boolean(challengeToken);

  // Compte à rebours avant de pouvoir demander un nouveau code.
  useEffect(() => {
    if (!challengeToken) return;

    const timer = setInterval(() => {
      setRemainingSeconds((seconds) => {
        if (seconds <= 1) {
          clearInterval(timer);
          return 0;
        }

        return seconds - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [challengeToken]);

  function redirectAfterLogin(me) {
    const redirectTo =
      getHomeRoute(me.roles) ||
      location.state?.from?.pathname ||
      '/';

    navigate(redirectTo, { replace: true });
  }

  // Première étape : email et mot de passe.
  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);

    const emailNormalise = email.trim().toLowerCase();

    if (!emailNormalise) {
      setError('Veuillez saisir votre adresse e-mail.');
      return;
    }

    if (!password) {
      setError('Veuillez saisir votre mot de passe.');
      return;
    }

    setSubmitting(true);

    try {
      const result = await login(emailNormalise, password);

      if (result?.verificationRequired) {
        setChallengeToken(result.challengeToken);
        setRemainingSeconds(60);
        setCode('');
        setPassword('');
        return;
      }

      // Connexion directe lorsque le code n'est pas nécessaire.
      redirectAfterLogin(result);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError(err.message || 'Identifiants invalides.');
      } else {
        setError(
          err?.message || 'Erreur de connexion, réessayez.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  // Deuxième étape : validation du code reçu par email.
  async function handleVerify(event) {
    event.preventDefault();
    setError(null);

    if (!/^[0-9]{6}$/.test(code)) {
      setError('Veuillez saisir un code valide à six chiffres.');
      return;
    }

    setSubmitting(true);

    try {
      const me = await verifyLogin(challengeToken, code);
      redirectAfterLogin(me);
    } catch (err) {
      setError(
        err?.message || 'Code incorrect ou expiré. Réessayez.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  // Renvoi du code après expiration du délai de 60 secondes.
  async function handleResend() {
    if (!challengeToken || remainingSeconds > 0 || resending) {
      return;
    }

    setError(null);
    setResending(true);

    try {
      await resendLoginCode(challengeToken);

      setCode('');
      setRemainingSeconds(60);
    } catch (err) {
      setError(
        err?.message || 'Impossible de renvoyer le code.'
      );
    } finally {
      setResending(false);
    }
  }

  // Retour au formulaire initial.
  function handleBack() {
    setChallengeToken(null);
    setCode('');
    setRemainingSeconds(0);
    setError(null);
  }

  const formattedTime = `00:${String(remainingSeconds).padStart(2, '0')}`;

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
              {verificationActive
                ? 'Vérification de votre identité'
                : 'Connexion à CMDS Sarl'}
            </CardTitle>

            <CardDescription>
              {verificationActive
                ? 'Confirmez votre identité à l’aide du code envoyé par email.'
                : 'Entrez vos identifiants pour accéder à votre espace.'}
            </CardDescription>
          </CardHeader>

          {error && (
            <div className="mx-6 mb-4 flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!verificationActive ? (
            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-5">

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
                      setEmail(event.target.value)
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
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Votre mot de passe"
                      value={password}
                      onChange={(event) =>
                        setPassword(event.target.value)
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
                        setShowPassword((value) => !value)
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
          ) : (
            <form onSubmit={handleVerify}>
              <CardContent className="space-y-5">

                <div className="flex flex-col items-center gap-3 rounded-xl bg-muted/50 p-5 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                    <Mail className="h-6 w-6 text-primary" />
                  </div>

                  <div className="space-y-1">
                    <p className="text-sm font-medium">
                      Un code de vérification a été envoyé à :
                    </p>

                    <p className="break-all text-sm font-semibold">
                      {email}
                    </p>
                  </div>
                </div>

                {/* CODE */}
                <div className="space-y-2">
                  <label
                    htmlFor="verification-code"
                    className="text-sm font-semibold"
                  >
                    Code de vérification
                  </label>

                  <Input
                    id="verification-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="000000"
                    value={code}
                    onChange={(event) =>
                      setCode(
                        event.target.value
                          .replace(/[^0-9]/g, '')
                          .slice(0, 6)
                      )
                    }
                    maxLength={6}
                    autoFocus
                    required
                    className="h-14 text-center text-2xl font-bold tracking-[0.5em]"
                  />

                  <p className="text-xs text-muted-foreground">
                    Saisissez les six chiffres reçus par email.
                    Le code expire après 10 minutes.
                  </p>
                </div>

              </CardContent>

              <CardFooter className="flex flex-col gap-3">

                <Button
                  type="submit"
                  className="h-12 w-full text-base font-semibold shadow-lg transition-all hover:shadow-xl active:scale-[0.98]"
                  disabled={submitting || code.length !== 6}
                >
                  {submitting
                    ? 'Vérification en cours...'
                    : 'Vérifier et accéder à mon espace'}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  className="h-11 w-full"
                  onClick={handleResend}
                  disabled={
                    submitting ||
                    resending ||
                    remainingSeconds > 0
                  }
                >
                  {resending
                    ? 'Envoi en cours...'
                    : remainingSeconds > 0
                      ? `Renvoyer le code dans ${formattedTime}`
                      : 'Renvoyer le code'}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={handleBack}
                  disabled={submitting || resending}
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Changer de compte
                </Button>

                <p className="text-center text-xs text-muted-foreground">
                  Pensez à vérifier vos courriers indésirables
                  si vous ne recevez pas le message.
                </p>

              </CardFooter>
            </form>
          )}

        </Card>
      </div>
    </div>
  );
}
