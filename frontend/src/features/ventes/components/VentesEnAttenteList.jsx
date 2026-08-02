import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/auth/useAuth';
import { ventesApi } from '@/api/ventes';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, AlertCircle, Package } from 'lucide-react';

export function VentesEnAttenteList({ onSelect, onAnnuler, onModifier }) {
  const { token } = useAuth();
  const [ventes, setVentes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [annulingId, setAnnulingId] = useState(null);

  const charger = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setVentes(await ventesApi.list(token, { statut: 'payee' }));
    } catch (err) {
      setError(err.message || 'Erreur lors du chargement des ventes.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { charger(); }, [charger]);

  async function confirmerAnnulation(id) {
    setAnnulingId(id);
    try {
      await ventesApi.annuler(id, token);
      setVentes((prev) => prev.filter((v) => v.id !== id));
      onAnnuler?.(id);
    } catch (err) {
      setError(err.message || "Erreur lors de l'annulation.");
    } finally {
      setAnnulingId(null);
      setConfirmId(null);
    }
  }

  if (loading) return <div className="flex justify-center p-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-3">
      {error && (
        <Card className="border-destructive/50 bg-destructive/10">
          <CardContent className="p-3 flex items-center gap-2 text-destructive text-sm"><AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}</CardContent>
        </Card>
      )}
      {ventes.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
          <Package className="w-10 h-10 mb-3 opacity-20" />
          <p className="font-medium">Aucune vente en attente de livraison.</p>
        </div>
      ) : ventes.map((v) => (
        <Card key={v.id} className={onSelect ? 'cursor-pointer hover:border-primary transition-colors' : ''} onClick={() => onSelect?.(v)}>
          <CardContent className="p-4 flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-semibold">{v.numero}</span>
                <Badge variant="secondary">À livrer</Badge>
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                {new Date(v.date).toLocaleString('fr-FR')}
                {(v.clientNom || v.clientPrenom) && ` — ${v.clientPrenom ?? ''} ${v.clientNom ?? ''}`.trim()}
              </p>
              <p className="text-xs text-muted-foreground mt-1">{v.lignes.map((l) => `${l.quantite}x ${l.produit.nom}`).join(', ')}</p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="font-bold tabular-nums">{parseFloat(v.montantTotal).toLocaleString('fr-FR')} F</span>
              {onModifier && (
                <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); onModifier(v); }}>Modifier</Button>
              )}
              {onAnnuler && (confirmId === v.id ? (
                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  <Button size="sm" variant="destructive" disabled={annulingId === v.id} onClick={() => confirmerAnnulation(v.id)}>
                    {annulingId === v.id ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirmer'}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setConfirmId(null)}>Non</Button>
                </div>
              ) : (
                <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); setConfirmId(v.id); }}>Annuler</Button>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}