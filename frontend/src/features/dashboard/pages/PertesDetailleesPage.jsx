import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/auth/useAuth';
import { useMagasins } from '@/features/magasins/hooks/useMagasins';
import { dashboardApi } from '@/api/dashboard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertCircle, ArrowLeft, Loader2, RefreshCw, PackageX } from 'lucide-react';

function formatMoney(value) {
  return `${Number(value || 0).toLocaleString('fr-FR')} F`;
}

function formatQuantity(value) {
  return Number(value || 0).toLocaleString('fr-FR', { maximumFractionDigits: 3 });
}

function causeVariant(cause) {
  switch (cause) {
    case 'perime': return 'destructive';
    case 'rupture_chaine_froid': return 'secondary';
    case 'incident_transport': return 'secondary';
    case 'defectueux': return 'outline';
    default: return 'outline';
  }
}

export default function PertesDetailleesPage() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');
  const { magasins } = useMagasins();
  const [magasinId, setMagasinId] = useState('');
  const [pertes, setPertes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const charger = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await dashboardApi.pertes(token, { startDate, endDate, magasinId });
      setPertes(Array.isArray(result) ? result : []);
    } catch (err) {
      setError(err?.message || 'Impossible de charger les pertes.');
    } finally {
      setLoading(false);
    }
  }, [token, startDate, endDate, magasinId]);

  useEffect(() => { charger(); }, [charger]);

  const totalPertes = pertes.reduce((total, perte) => total + Number(perte.montant || 0), 0);
  const totalQuantite = pertes.reduce((total, perte) => total + Number(perte.quantite || 0), 0);

  return (
    <div className="w-full min-w-0 space-y-4 sm:space-y-5 lg:space-y-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <Button variant="ghost" size="icon" className="shrink-0" onClick={() => navigate('/app/dashboard')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">
              <PackageX className="h-5 w-5 shrink-0" />
              <span className="truncate">Détails des pertes</span>
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">{startDate || 'Début'} → {endDate || 'Fin'}</p>
          </div>
        </div>
        <div className="flex w-full flex-col gap-2 sm:flex-row xl:w-auto">
          <select value={magasinId} onChange={(e) => setMagasinId(e.target.value)} className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm shadow-sm sm:w-auto">
            <option value="">Tous les magasins</option>
            {magasins.map((m) => <option key={m.id} value={m.id}>{m.nom}</option>)}
          </select>
          <Button variant="outline" size="sm" onClick={charger} disabled={loading} className="w-full sm:w-auto">
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Actualiser
          </Button>
        </div>
      </div>

      {error && (
        <Card className="border-destructive/50 bg-destructive/10">
          <CardContent className="flex items-center gap-2 p-3 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" /> {error}
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Valeur totale des pertes</p>
            <p className="mt-1 text-xl font-bold sm:text-2xl">{formatMoney(totalPertes)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Nombre d'opérations</p>
            <p className="mt-1 text-xl font-bold sm:text-2xl">{pertes.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Quantité totale</p>
            <p className="mt-1 text-xl font-bold sm:text-2xl">{formatQuantity(totalQuantite)}</p>
          </CardContent>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <CardHeader><CardTitle>Historique des pertes</CardTitle></CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex justify-center p-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
          ) : pertes.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
              <PackageX className="mb-3 h-10 w-10 text-muted-foreground" />
              <p className="font-medium">Aucune perte</p>
              <p className="mt-1 text-sm text-muted-foreground">Aucune perte n'a été enregistrée sur cette période.</p>
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead className="hidden md:table-cell">Magasin</TableHead>
                    <TableHead>Produit</TableHead>
                    <TableHead className="text-right">Quantité</TableHead>
                    <TableHead className="hidden lg:table-cell">Cause</TableHead>
                    <TableHead className="text-right">Valeur</TableHead>
                    <TableHead className="hidden md:table-cell">Déclaré par</TableHead>
                    <TableHead className="hidden lg:table-cell">Commentaire</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pertes.map((perte) => (
                    <TableRow key={perte.id}>
                      <TableCell className="whitespace-nowrap">{new Date(perte.date).toLocaleDateString('fr-FR')}</TableCell>
                      <TableCell className="hidden md:table-cell">{perte.magasin?.nom}</TableCell>
                      <TableCell>
                        <p className="font-medium">{perte.produit?.nom}</p>
                        <p className="text-xs text-muted-foreground">{perte.produit?.categorie}</p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right">{formatQuantity(perte.quantite)} {perte.produit?.unite}</TableCell>
                      <TableCell className="hidden lg:table-cell"><Badge variant={causeVariant(perte.cause?.value)}>{perte.cause?.label || perte.cause?.value}</Badge></TableCell>
                      <TableCell className="whitespace-nowrap text-right font-semibold">{formatMoney(perte.montant)}</TableCell>
                      <TableCell className="hidden md:table-cell">{perte.declarePar?.nom || '—'}</TableCell>
                      <TableCell className="hidden lg:table-cell max-w-[260px]"><span className="block truncate" title={perte.commentaire || ''}>{perte.commentaire || '—'}</span></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}