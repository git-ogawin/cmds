import { useLivraisons } from '../hooks/useLivraisons';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Truck, Play, CheckCircle, AlertTriangle, MapPin } from 'lucide-react';

export default function ChauffeurPage() {
  const { livraisons, loading, updateStatut } = useLivraisons();

  if (loading) {
    return <div className="flex justify-center p-8"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="text-center">
        <h2 className="text-2xl font-bold tracking-tight">Mes Tournées</h2>
        <p className="text-muted-foreground">Suivez et mettez à jour vos livraisons.</p>
      </div>

      {livraisons.length === 0 ? (
        <Card><CardContent className="p-6 text-center text-muted-foreground">Aucune livraison assignée pour le moment.</CardContent></Card>
      ) : (
        livraisons.map((l) => (
          <Card key={l.id} className="shadow-lg">
            <CardHeader className="pb-2">
              <div className="flex justify-between items-center">
                <CardTitle className="text-lg flex items-center gap-2"><Truck className="w-5 h-5" /> {l.vehicule}</CardTitle>
                <Badge variant="outline" className="uppercase">{l.statut.replace('_', ' ')}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                {l.transferts.map((t, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-sm bg-muted p-2 rounded-md">
                    <MapPin className="w-4 h-4 text-primary" />
                    <span><strong>{t.source}</strong> -&gt; <strong>{t.destination}</strong></span>
                  </div>
                ))}
              </div>

              {l.dateDepart && <p className="text-xs text-muted-foreground">Départé à : {l.dateDepart}</p>}

              {/* Boutons d'action tactiles */}
              <div className="flex flex-col gap-2 pt-2">
                {l.statut === 'en_preparation' && (
                  <Button size="lg" className="h-14 text-lg bg-primary" onClick={() => updateStatut(l.id, 'en_cours')}>
                    <Play className="w-5 h-5 mr-2" /> Démarrer la tournée
                  </Button>
                )}
                {l.statut === 'en_cours' && (
                  <>
                    <Button size="lg" className="h-14 text-lg bg-success hover:bg-success/90 text-success-foreground" onClick={() => updateStatut(l.id, 'livree')}>
                      <CheckCircle className="w-5 h-5 mr-2" /> Terminer (Livré)
                    </Button>
                    <Button size="lg" variant="destructive" className="h-12" onClick={() => updateStatut(l.id, 'incident')}>
                      <AlertTriangle className="w-5 h-5 mr-2" /> Signaler un incident
                    </Button>
                  </>
                )}
                {l.statut === 'livree' && (
                  <div className="text-center text-success font-medium flex items-center justify-center gap-2 py-2">
                    <CheckCircle className="w-5 h-5" /> Tournée terminée
                  </div>
                )}
                {l.statut === 'incident' && (
                  <div className="text-center text-destructive font-medium flex items-center justify-center gap-2 py-2">
                    <AlertTriangle className="w-5 h-5" /> Incident signalé au gestionnaire
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}