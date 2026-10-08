import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motDePasseApi } from '@/api/motDePasse';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CheckCircle } from 'lucide-react';

export function MotDePasseOubliePage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await motDePasseApi.demanderReinitialisation(email);
    } finally {
      setSubmitting(false);
      setSent(true);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
      <Card className="w-full max-w-sm mx-2 shadow-lg animate-[fadeInUp_0.5s_ease-out]">
        <CardHeader className="space-y-1 text-center">
          <CardTitle className="text-xl font-extrabold">
            Mot de passe oublié
          </CardTitle>
          <CardDescription>
            Entrez votre email pour recevoir un lien de réinitialisation.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {sent ? (
            <div className="flex flex-col items-center text-center p-4">
              <CheckCircle className="w-12 h-12 text-green-600 mb-2" />
              <p className="text-sm">
                Si un compte existe pour cette adresse, un email a été envoyé.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                type="email"
                placeholder="votre@mail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                className="w-full"
              />
              <Button
                type="submit"
                className="w-full h-12 text-base font-semibold shadow-lg 
                           hover:shadow-xl active:scale-[0.97] transition-all"
                disabled={submitting}
              >
                {submitting ? 'Envoi en cours...' : 'Envoyer le lien'}
              </Button>
              <div className="text-center">
                <Link
                  to="/login"
                  className="text-sm text-primary hover:underline"
                >
                  Retour à la connexion
                </Link>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
