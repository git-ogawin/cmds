import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/auth/useAuth';
import { ApiError } from '@/api/client';
import { getHomeRoute } from '@/auth/roles';

// Composants UI shadcn
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AlertCircle } from 'lucide-react';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [email, setEmail] = useState('admin@example.com'); // Pré-rempli pour tes tests
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const me = await login(email, password); // on récupère le retour, actuellement ignoré
      const redirectTo = location.state?.from?.pathname || getHomeRoute(me.roles);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      // On garde ta logique précise pour la gestion des erreurs 401 de Symfony
      if (err instanceof ApiError && err.status === 401) {
        setError(err.message || 'Identifiants invalides.');
      } else {
        setError('Erreur de connexion, réessaie.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-center mb-4">
            <div className="w-12 h-12 rounded-lg bg-primary flex items-center justify-center text-primary-foreground text-2xl font-bold">
              C
            </div>
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight">Connexion à CMDS Sarl</CardTitle>
          <CardDescription className="text-muted-foreground">
            Entrez vos identifiants pour accéder à votre espace.
          </CardDescription>
        </CardHeader>
        
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {error && (
              <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-md flex items-center gap-2 border border-destructive/20">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}
            
            <div className="space-y-2">
              {/* J'utilise une balise label standard car tu n'as pas généré le composant Label de shadcn, 
                  mais le style Tailwind lui donne le même look */}
              <label htmlFor="email" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                Adresse e-mail
              </label>
              <Input 
                id="email" 
                type="email" 
                placeholder="admin@example.com" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                required
              />
            </div>
            
            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                Mot de passe
              </label>
              <Input 
                id="password" 
                type="password" 
                placeholder="••••••••••" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>
          </CardContent>
          
          <CardFooter className="flex flex-col gap-4">
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? 'Connexion en cours...' : 'Se connecter'}
            </Button>
            <p className="text-xs text-center text-muted-foreground">
              Application réservée au personnel autorisé.
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}