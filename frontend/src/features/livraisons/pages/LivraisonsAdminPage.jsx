import { useState, useEffect } from 'react';
import { useLivraisons } from '../hooks/useLivraisons';
import { apiFetch } from '@/api/client';
import { useAuth } from '@/auth/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Truck, Plus, Loader2, X, CheckCircle } from 'lucide-react';

export default function LivraisonsAdminPage() {
  const { token } = useAuth();
  const { livraisons, loading, isProcessing, createLivraison } = useLivraisons();
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const [vehicules, setVehicules] = useState([]);
  const [chauffeurs, setChauffeurs] = useState([]);
  const [transfertsAttente, setTransfertsAttente] = useState([]);
  
  const [form, setForm] = useState({ vehiculeId: '', chauffeurId: '', transfertIds: [] });

  // Charger les véhicules, chauffeurs et transferts sans livraison pour le modal
  useEffect(() => {
    if (isModalOpen) {
      // Récupère les véhicules
      apiFetch('/api/vehicules', { token }).then(setVehicules).catch(console.error);
      // Récupère les chauffeurs
      apiFetch('/api/users?role=ROLE_CHAUFFEUR', { token }).then(setChauffeurs).catch(console.error);
      // Récupère les transferts en attente de livraison
      apiFetch('/api/transferts?attente=1', { token }).then(setTransfertsAttente).catch(console.error);
    }
  }, [isModalOpen, token]);

  const handleToggleTransfert = (id) => {
    setForm(prev => {
      const exists = prev.transfertIds.includes(id);
      return {
        ...prev,
        transfertIds: exists ? prev.transfertIds.filter(t => t !== id) : [...prev.transfertIds, id]
      };
    });
  };

  const handleSubmit = async () => {
    try {
      await createLivraison(form);
      setIsModalOpen(false);
      setForm({ vehiculeId: '', chauffeurId: '', transfertIds: [] });
    } catch (err) {
      alert("Erreur lors de la planification.");
    }
  };

  const statutBadge = (statut) => {
    const colors = {
      en_preparation: 'bg-warning/10 text-warning border-warning/20',
      en_cours: 'bg-primary/10 text-primary border-primary/20',
      livree: 'bg-success/10 text-success border-success/20',
      incident: 'bg-destructive/10 text-destructive border-destructive/20'
    };
    return <Badge variant="outline" className={`${colors[statut] || ''} uppercase`}>{statut.replace('_', ' ')}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Gestion Logistique</h2>
          <p className="text-muted-foreground">Planifiez et suivez les tournées de livraison.</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} className="gap-2">
          <Plus className="w-4 h-4" /> Planifier une tournée
        </Button>
      </div>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Truck className="w-5 h-5" /> Tournées en cours et passées</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center p-8"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Véhicule</TableHead>
                    <TableHead>Chauffeur</TableHead>
                    <TableHead className="hidden md:table-cell">Arrêts (Transferts)</TableHead>
                    <TableHead className="hidden md:table-cell">Départ</TableHead>
                    <TableHead>Statut</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {livraisons.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-6">Aucune livraison planifiée.</TableCell></TableRow>
                  ) : (
                    livraisons.map((l) => (
                      <TableRow key={l.id}>
                        <TableCell className="font-medium">{l.vehicule}</TableCell>
                        <TableCell>{l.chauffeur}</TableCell>
                        <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                          {l.transferts.map(t => t.destination).join(' -> ')}
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-sm">{l.dateDepart || '-'}</TableCell>
                        <TableCell>{statutBadge(l.statut)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* MODALE DE PLANIFICATION */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader><DialogTitle>Planifier une tournée</DialogTitle></DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Véhicule</label>
              <select value={form.vehiculeId} onChange={(e) => setForm({...form, vehiculeId: e.target.value})} className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm">
                <option value="">Sélectionner...</option>
                {vehicules.map(v => <option key={v.id} value={v.id}>{v.immatriculation}</option>)}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Chauffeur</label>
              <select value={form.chauffeurId} onChange={(e) => setForm({...form, chauffeurId: e.target.value})} className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm">
                <option value="">Sélectionner...</option>
                {chauffeurs.map(c => <option key={c.id} value={c.id}>{c.nom} {c.prenom}</option>)}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Transferts à embarquer</label>
              <div className="border rounded-md p-2 max-h-40 overflow-y-auto space-y-2">
                {transfertsAttente.length === 0 ? <p className="text-xs text-muted-foreground text-center p-2">Aucun transfert en attente.</p> : 
                  transfertsAttente.map(t => (
                    <div key={t.id} onClick={() => handleToggleTransfert(t.id)} className={`flex items-center gap-2 p-2 rounded cursor-pointer ${form.transfertIds.includes(t.id) ? 'bg-primary/10' : 'hover:bg-muted'}`}>
                      <div className={`w-4 h-4 rounded border ${form.transfertIds.includes(t.id) ? 'bg-primary border-primary' : 'border-input'}`}>
                        {form.transfertIds.includes(t.id) && <CheckCircle className="w-4 h-4 text-primary-foreground" />}
                      </div>
                      <span className="text-sm">{t.magasinSource} -&gt; {t.magasinDestination}</span>
                    </div>
                  ))
                }
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>Annuler</Button>
            <Button onClick={handleSubmit} disabled={isProcessing || !form.vehiculeId || !form.chauffeurId || form.transfertIds.length === 0}>
              {isProcessing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Valider
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}