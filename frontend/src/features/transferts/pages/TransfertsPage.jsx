import { useState, useMemo, useEffect } from 'react';
import { useAuth } from '@/auth/useAuth';
import { ROLES } from '@/auth/roles';
import { useProduits } from '@/features/produits/hooks/useProduits';
import { useMagasins } from '@/features/magasins/hooks/useMagasins';
import { useTransferts } from '../hooks/useTransferts';
import { normaliserDecimal } from '@/utils/format';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Search, ArrowRight, Plus, Minus, Loader2, CheckCircle, X, Store, AlertCircle } from 'lucide-react';

function badgeVariantPourStatut(statut) {
  if (statut === 'livre') return 'success';
  if (statut === 'annule') return 'destructive';
  return 'secondary'; // en_preparation, en_route
}

export default function TransfertsPage() {
  const { user } = useAuth();
  const isAdmin = user?.roles?.includes(ROLES.ADMIN);

  const { magasins } = useMagasins();
  const [sourceId, setSourceId] = useState(user?.magasinId || user?.magasin?.id || '');
  const [destinationId, setDestinationId] = useState('');

  useEffect(() => {
    if (!isAdmin && user?.magasin?.id) {
      setSourceId(user.magasin.id);
    }
  }, [user, isAdmin]);

  const { produits, loading, refetch } = useProduits(sourceId);

  const {
    createTransfert,
    confirmerTransfert,
    annulerTransfert,
    isProcessing,
    transferts: historique,
    loading: loadingHistory,
    error: historyError,
    startDate, setStartDate,
    endDate, setEndDate,
    magasinId, setMagasinId,
    direction, setDirection,
    refetch: refetchHistory,
  } = useTransferts();

  const [searchTerm, setSearchTerm] = useState('');
  const [panier, setPanier] = useState([]);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState(null);
  const [historyActionError, setHistoryActionError] = useState(null);

  useEffect(() => {
    setPanier([]);
    setError(null);
  }, [sourceId]);

  // "direction" n'a de sens que rapporte a un magasin precis : pour l'admin,
  // ca suppose qu'un magasin est deja choisi dans le filtre. Si l'admin
  // revient a "Tous les magasins", on reinitialise pour eviter un filtre
  // sans reference.
  useEffect(() => {
    if (isAdmin && !magasinId) {
      setDirection('');
    }
  }, [isAdmin, magasinId, setDirection]);

  const filteredProduits = useMemo(() => {
    return produits.filter((p) => p.nom.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [produits, searchTerm]);

  const ajouterAuPanier = (produit) => {
    setError(null);
    setPanier((prev) => {
      const existing = prev.find((p) => p.produitId === produit.id);
      if (existing) {
        return prev.map((p) =>
          p.produitId === produit.id ? { ...p, quantite: String((parseFloat(p.quantite) || 0) + 1) } : p
        );
      }
      const nouvelItem = {
        produitId: produit.id,
        nom: produit.nom,
        quantite: '1',
        unite: produit.uniteGros,
        stockDispo: produit.stockQuantite,
      };
      return [nouvelItem, ...prev];
    });
  };

  const incrementerQuantite = (produitId, delta) => {
    setPanier((prev) =>
      prev.map((p) => {
        if (p.produitId === produitId) {
          let newQte = (parseFloat(p.quantite) || 0) + delta;
          if (newQte < 0.01) newQte = 0.01;
          return { ...p, quantite: String(newQte) };
        }
        return p;
      })
    );
  };

  const definirQuantite = (produitId, value) => {
    const cleanValue = normaliserDecimal(value);
    setPanier((prev) => prev.map((p) => (p.produitId === produitId ? { ...p, quantite: cleanValue } : p)));
  };

  const retirerDuPanier = (produitId) => {
    setPanier((prev) => prev.filter((p) => p.produitId !== produitId));
  };

  const handleEnregistrer = async () => {
    setError(null);
    setSuccess(null);

    if (!sourceId || !destinationId) return setError('Veuillez sélectionner le magasin source et destination.');
    if (sourceId === destinationId) return setError('Le magasin source et destination doivent être différents.');
    if (panier.length === 0) return setError('Le transfert doit contenir au moins un produit.');

    for (const item of panier) {
      const qte = parseFloat(item.quantite);
      if (isNaN(qte) || qte <= 0) return setError(`Quantité invalide pour "${item.nom}".`);
      if (qte > parseFloat(item.stockDispo)) return setError(`Stock insuffisant pour "${item.nom}". Dispo: ${item.stockDispo} ${item.unite}.`);
    }

    const payload = {
      magasinSourceId: sourceId,
      magasinDestinationId: destinationId,
      lignes: panier.map((p) => ({
        produitId: p.produitId,
        quantite: String(parseFloat(p.quantite)),
      })),
    };

    try {
      await createTransfert(payload);
      setSuccess('Transfert créé — en attente de réception par le magasin destination.');
      setPanier([]);
      refetch();
      setTimeout(() => setSuccess(null), 5000);
    } catch (err) {
      setError(err.message || 'Erreur lors du transfert.');
    }
  };

  const handleConfirmer = async (id) => {
    setHistoryActionError(null);
    try {
      await confirmerTransfert(id);
      refetch();
    } catch (err) {
      setHistoryActionError(err.message || 'Erreur lors de la confirmation.');
    }
  };

  const handleAnnuler = async (id) => {
    setHistoryActionError(null);
    try {
      await annulerTransfert(id);
      refetch();
    } catch (err) {
      setHistoryActionError(err.message || "Erreur lors de l'annulation.");
    }
  };

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    refetchHistory();
  };

  // le filtre de direction n'est affiche que quand il a une reference claire :
  // toujours pour le gerant (son propre magasin), seulement si un magasin est
  // choisi pour l'admin
  const afficherFiltreDirection = !isAdmin || !!magasinId;

  const boutonsAction = (t) => (
    <>
      {t.peutConfirmer && (
        <Button
          size="sm"
          variant="outline"
          className="h-7 text-xs border-success text-success hover:bg-success/10"
          onClick={() => handleConfirmer(t.id)}
          disabled={isProcessing}
        >
          Confirmer réception
        </Button>
      )}
      {t.peutAnnuler && (
        <Button
          size="sm"
          variant="outline"
          className="h-7 text-xs border-destructive text-destructive hover:bg-destructive/10"
          onClick={() => handleAnnuler(t.id)}
          disabled={isProcessing}
        >
          Annuler
        </Button>
      )}
    </>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-8rem)]">
        {/* COLONNE GAUCHE : CATALOGUE */}
        <div className="flex-1 flex flex-col gap-4">
          <h2 className="text-2xl font-bold tracking-tight">Transfert de Stock Inter-Magasins</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
            <div className="space-y-1">
              <label className="text-sm font-medium flex items-center gap-1"><Store className="w-4 h-4" /> Magasin Source</label>
              <select
                value={sourceId}
                onChange={(e) => setSourceId(e.target.value)}
                disabled={!isAdmin}
                className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="" disabled>Sélectionner...</option>
                {magasins.map((m) => <option key={m.id} value={m.id}>{m.nom}</option>)}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium flex items-center gap-1"><Store className="w-4 h-4" /> Magasin Destination</label>
              <select
                value={destinationId}
                onChange={(e) => setDestinationId(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="" disabled>Sélectionner...</option>
                {magasins.filter((m) => m.id !== sourceId).map((m) => <option key={m.id} value={m.id}>{m.nom}</option>)}
              </select>
            </div>
          </div>

          {error && (
            <Card className="border-destructive/50 bg-destructive/10">
              <CardContent className="p-3 flex items-center gap-2 text-destructive text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
              </CardContent>
            </Card>
          )}

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              placeholder="Rechercher un produit..."
              className="pl-10 h-12 text-base bg-card"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              disabled={!sourceId}
            />
          </div>

          <div className="flex-1 overflow-y-auto pr-2 pb-4">
            {loading ? (
              <div className="flex justify-center p-8"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredProduits.map((produit) => {
                  const stockDispo = parseFloat(produit.stockQuantite || 0);
                  const enRupture = stockDispo <= 0;
                  return (
                    <button
                      key={produit.id}
                      onClick={() => ajouterAuPanier(produit)}
                      disabled={enRupture}
                      className={`flex flex-col justify-between p-4 border-2 rounded-xl transition-all text-left h-32 bg-card shadow-sm hover:shadow-md
                        ${enRupture ? 'opacity-50 cursor-not-allowed border-muted' : 'hover:border-primary hover:bg-accent/50 border-border'}`}
                    >
                      <div>
                        <span className="font-bold text-sm block leading-tight">{produit.nom}</span>
                        <span className="text-xs text-muted-foreground">{produit.categorie}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-medium px-1.5 py-0.5 rounded ${enRupture ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground'}`}>
                          {enRupture ? 'Rupture' : `Stock: ${stockDispo} ${produit.uniteGros}`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* COLONNE DROITE : PANIER */}
        <div className="w-full lg:w-[400px] flex flex-col bg-card border rounded-2xl shadow-xl overflow-hidden">
          <div className="p-5 border-b bg-primary/5">
            <h3 className="font-bold text-xl flex items-center gap-2 text-primary">
              <ArrowRight className="w-6 h-6" /> Marchandise à transférer
            </h3>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {panier.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
                <ArrowRight className="w-12 h-12 mb-4 opacity-20" />
                <p className="font-medium">Liste vide</p>
                <p className="text-sm">Cliquez sur un produit pour l'ajouter.</p>
              </div>
            ) : (
              panier.map((item) => (
                <div key={item.produitId} className="flex flex-col gap-2 p-3 border rounded-xl bg-background">
                  <div className="flex justify-between items-start">
                    <span className="font-semibold text-sm">{item.nom}</span>
                    <button onClick={() => retirerDuPanier(item.produitId)} className="text-destructive hover:bg-destructive/10 p-1 rounded">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 bg-muted rounded-lg p-1">
                      <button onClick={() => incrementerQuantite(item.produitId, -1)} className="p-1 hover:bg-card rounded-md shadow-sm"><Minus className="w-4 h-4" /></button>
                      <Input
                        type="text" inputMode="decimal"
                        value={item.quantite}
                        onChange={(e) => definirQuantite(item.produitId, e.target.value)}
                        className="h-8 w-16 text-center font-bold text-sm tabular-nums px-1 bg-card border-0"
                      />
                      <button onClick={() => incrementerQuantite(item.produitId, 1)} className="p-1 hover:bg-card rounded-md shadow-sm"><Plus className="w-4 h-4" /></button>
                      <span className="text-xs text-muted-foreground ml-1">{item.unite}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">Dispo: {item.stockDispo}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="p-5 border-t bg-card">
            {success && (
              <div className="p-3 mb-3 border border-success rounded-xl bg-success/10 flex items-center gap-2 text-success font-medium">
                <CheckCircle className="w-5 h-5 flex-shrink-0" />
                <span className="text-sm">{success}</span>
              </div>
            )}
            <Button
              className="w-full h-14 text-lg font-bold shadow-lg"
              onClick={handleEnregistrer}
              disabled={isProcessing || panier.length === 0}
            >
              {isProcessing ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
              Valider le transfert
            </Button>
          </div>
        </div>
      </div>

      {/* HISTORIQUE DES TRANSFERTS AVEC FILTRES */}
      <Card>
        <CardHeader>
          <CardTitle>Historique des transferts</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleFilterSubmit} className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-end gap-4 mb-6 pb-4 border-b">
            {isAdmin && (
              <div className="flex flex-col gap-1 w-full sm:w-auto">
                <label className="text-xs font-medium text-muted-foreground">Magasin</label>
                <select
                  value={magasinId}
                  onChange={(e) => setMagasinId(e.target.value)}
                  className="flex h-9 w-full sm:w-auto rounded-md border border-input bg-card px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="">Tous les magasins</option>
                  {magasins.map((m) => (
                    <option key={m.id} value={m.id}>{m.nom}</option>
                  ))}
                </select>
              </div>
            )}

            {afficherFiltreDirection && (
              <div className="flex flex-col gap-1 w-full sm:w-auto">
                <label className="text-xs font-medium text-muted-foreground">Sens</label>
                <select
                  value={direction}
                  onChange={(e) => setDirection(e.target.value)}
                  className="flex h-9 w-full sm:w-auto rounded-md border border-input bg-card px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="">Tous</option>
                  <option value="entrant">Reçus (entrant)</option>
                  <option value="sortant">Envoyés (sortant)</option>
                </select>
              </div>
            )}

            <div className="flex flex-col gap-1 w-full sm:w-auto">
              <label className="text-xs font-medium text-muted-foreground">Date de début</label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full sm:w-auto" />
            </div>
            <div className="flex flex-col gap-1 w-full sm:w-auto">
              <label className="text-xs font-medium text-muted-foreground">Date de fin</label>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full sm:w-auto" />
            </div>

            <div className="flex gap-2 w-full sm:w-auto">
              <Button type="submit" size="sm" className="gap-1 h-9 flex-1 sm:flex-initial">
                <Search className="w-4 h-4" /> Filtrer
              </Button>
              {(startDate || endDate || magasinId || direction) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-9 flex-1 sm:flex-initial"
                  onClick={() => { setStartDate(''); setEndDate(''); setMagasinId(''); setDirection(''); }}
                >
                  Réinitialiser
                </Button>
              )}
            </div>
          </form>

          {historyActionError && (
            <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-md flex items-center gap-2 border border-destructive/20 mb-4">
              <AlertCircle className="w-4 h-4" /> {historyActionError}
            </div>
          )}

          {historyError ? (
            <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-md flex items-center gap-2 border border-destructive/20">
              <AlertCircle className="w-4 h-4" /> {historyError}
            </div>
          ) : loadingHistory ? (
            <div className="flex justify-center p-4"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
          ) : historique.length === 0 ? (
            <p className="text-center text-muted-foreground py-6">Aucun transfert trouvé pour cette période.</p>
          ) : (
            <>
              {/* Vue mobile : cartes empilees. Un tableau a 6 colonnes force un
                  defilement horizontal peu pratique sur telephone — en dessous
                  de md, chaque transfert devient une carte lisible d'un coup. */}
              <div className="md:hidden space-y-3">
                {historique.map((t) => (
                  <div key={t.id} className="border rounded-xl p-4 bg-background space-y-2">
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-sm font-medium">{t.date}</span>
                      <Badge variant={badgeVariantPourStatut(t.statut)} className="uppercase text-xs shrink-0">
                        {t.statut.replace('_', ' ')}
                      </Badge>
                    </div>
                    <div className="text-sm flex items-center flex-wrap gap-1">
                      <span className="text-muted-foreground">{t.magasinSource}</span>
                      <ArrowRight className="w-3 h-3 shrink-0" />
                      <span className="font-medium">{t.magasinDestination}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t.lignes.map((l) => `${l.quantite}x ${l.produit}`).join(', ')}
                    </p>
                    {(t.peutConfirmer || t.peutAnnuler) && (
                      <div className="flex gap-2 pt-1">{boutonsAction(t)}</div>
                    )}
                  </div>
                ))}
              </div>

              {/* Vue desktop : tableau classique, cache sous md */}
              <div className="hidden md:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Source</TableHead>
                      <TableHead>Destination</TableHead>
                      <TableHead>Produits</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {historique.map((t) => (
                      <TableRow key={t.id}>
                        <TableCell className="font-medium whitespace-nowrap">{t.date}</TableCell>
                        <TableCell>{t.magasinSource}</TableCell>
                        <TableCell>{t.magasinDestination}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {t.lignes.map((l) => `${l.quantite}x ${l.produit}`).join(', ')}
                        </TableCell>
                        <TableCell>
                          <Badge variant={badgeVariantPourStatut(t.statut)} className="uppercase">
                            {t.statut.replace('_', ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">{boutonsAction(t)}</div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
