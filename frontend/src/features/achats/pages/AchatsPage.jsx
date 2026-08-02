import { useState, useMemo } from 'react';
import { useAuth } from '@/auth/useAuth';
import { ROLES } from '@/auth/roles';
import { useProduits } from '@/features/produits/hooks/useProduits';
import { useMagasins } from '@/features/magasins/hooks/useMagasins';
import { useAchats } from '../hooks/useAchats';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Search, ShoppingCart, Plus, Minus, Loader2, CheckCircle, X, Store, AlertCircle } from 'lucide-react';

export default function AchatsPage() {
  const { user, token } = useAuth();
  const isAdmin = user?.roles?.includes(ROLES.ADMIN);
  
  const { magasins } = useMagasins();
  const [selectedMagasinId, setSelectedMagasinId] = useState(user?.magasinId || user?.magasin?.id || '');

  const { produits, loading } = useProduits(selectedMagasinId);
  const { createAchat, isProcessing } = useAchats();
  
  const [fournisseur, setFournisseur] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [panier, setPanier] = useState([]);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState(null);

  const filteredProduits = useMemo(() => {
    return produits.filter(p => p.nom.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [produits, searchTerm]);

  // Calcul du total avec protection contre les NaN
  const totalAchat = useMemo(() => {
    return panier.reduce((sum, item) => {
      const qte = parseFloat(item.quantite) || 0;
      const prix = parseFloat(item.prixUnitaire) || 0;
      return sum + (qte * prix);
    }, 0);
  }, [panier]);

  const ajouterAuPanier = (produit) => {
    setPanier(prev => {
      const existing = prev.find(p => p.produitId === produit.id);
      if (existing) {
        return prev.map(p => p.produitId === produit.id ? { ...p, quantite: String((parseFloat(p.quantite) || 0) + 1) } : p);
      }
      return [...prev, {
        produitId: produit.id,
        nom: produit.nom,
        quantite: '1',
        prixUnitaire: produit.prixAchat,
        unite: produit.uniteGros || produit.unite // Sécurité si l'API renvoie juste 'unite'
      }];
    });
  };

  // Fonction pour les boutons + et - (delta)
  const incrementerQuantite = (produitId, delta) => {
    setPanier(prev => prev.map(p => {
      if (p.produitId === produitId) {
        let newQte = (parseFloat(p.quantite) || 0) + delta;
        if (newQte < 0.01) newQte = 0.01;
        return { ...p, quantite: String(newQte) };
      }
      return p;
    }));
  };

  // Fonction pour la saisie manuelle (valeur absolue)
  const definirQuantite = (produitId, value) => {
    // On autorise la chaîne vide ou les nombres valides
    let val = value.replace(/[^0-9.]/g, '');
    setPanier(prev => prev.map(p => p.produitId === produitId ? { ...p, quantite: val } : p));
  };

  const definirPrix = (produitId, value) => {
    let val = value.replace(/[^0-9.]/g, '');
    setPanier(prev => prev.map(p => p.produitId === produitId ? { ...p, prixUnitaire: val } : p));
  };

  const retirerDuPanier = (produitId) => {
    setPanier(prev => prev.filter(p => p.produitId !== produitId));
  };

  const handleEnregistrer = async () => {
    setError(null);
    setSuccess(null);

    if (!fournisseur.trim()) return setError("Veuillez renseigner le nom du fournisseur.");
    if (!selectedMagasinId) return setError("Veuillez sélectionner un magasin récepteur.");
    if (panier.length === 0) return setError("L'achat doit contenir au moins un produit.");

    // Validation finale des données avant envoi
    for (const item of panier) {
      const qte = parseFloat(item.quantite);
      const prix = parseFloat(item.prixUnitaire);
      if (isNaN(qte) || qte <= 0) return setError(`Quantité invalide pour "${item.nom}".`);
      if (isNaN(prix) || prix < 0) return setError(`Prix invalide pour "${item.nom}".`);
    }

    const payload = {
      magasinId: selectedMagasinId,
      fournisseur,
      lignes: panier.map(p => ({
        produitId: p.produitId,
        quantite: String(parseFloat(p.quantite)),
        prixUnitaire: String(parseFloat(p.prixUnitaire))
      }))
    };

    try {
      const response = await createAchat(payload);
      setSuccess(`Achat enregistré avec succès ! Total : ${parseFloat(response.montantTotal).toLocaleString('fr-FR')} F`);
      setPanier([]);
      setFournisseur('');
      setTimeout(() => setSuccess(null), 5000);
    } catch (err) {
      setError(err.message || "Erreur lors de l'enregistrement de l'achat.");
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-8rem)]">
      
      {/* COLONNE GAUCHE : CATALOGUE & INFOS */}
      <div className="flex-1 flex flex-col gap-4">
        <h2 className="text-2xl font-bold tracking-tight">Réception d'Achat (Approvisionnement)</h2>

        {/* Sélection Magasin et Fournisseur */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-sm font-medium flex items-center gap-1"><Store className="w-4 h-4" /> Magasin récepteur</label>
            <select 
              value={selectedMagasinId} 
              onChange={(e) => setSelectedMagasinId(e.target.value)}
              disabled={!isAdmin}
              className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="" disabled>Sélectionner un magasin...</option>
              {magasins.map(m => (
                <option key={m.id} value={m.id}>{m.nom}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium">Fournisseur</label>
            <Input 
              placeholder="Nom du fournisseur (ex: Pêcheur S.A.)" 
              value={fournisseur}
              onChange={(e) => setFournisseur(e.target.value)}
              className="bg-card"
            />
          </div>
        </div>

        {/* Affichage des erreurs inline */}
        {error && (
          <Card className="border-destructive/50 bg-destructive/10">
            <CardContent className="p-3 flex items-center gap-2 text-destructive text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </CardContent>
          </Card>
        )}

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input 
            placeholder="Rechercher un produit à ajouter..." 
            className="pl-10 h-12 text-base bg-card"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex-1 overflow-y-auto pr-2 pb-4">
          {loading ? (
            <div className="flex justify-center p-8"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredProduits.map(produit => (
                <button 
                  key={produit.id} 
                  onClick={() => ajouterAuPanier(produit)}
                  className="flex flex-col justify-between p-4 border-2 rounded-xl hover:border-primary hover:bg-accent/50 transition-all text-left h-32 bg-card shadow-sm hover:shadow-md"
                >
                  <div>
                    <span className="font-bold text-sm block leading-tight">{produit.nom}</span>
                    <span className="text-xs text-muted-foreground">{produit.categorie}</span>
                  </div>
                  <span className="text-primary font-extrabold text-lg">
                    {parseFloat(produit.prixAchat).toLocaleString('fr-FR')} F <span className="text-xs font-normal">/ {produit.uniteGros || produit.unite}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* COLONNE DROITE : PANIER D'ACHAT */}
      <div className="w-full lg:w-[400px] flex flex-col bg-card border rounded-2xl shadow-xl overflow-hidden">
        <div className="p-5 border-b bg-primary/5">
          <h3 className="font-bold text-xl flex items-center gap-2 text-primary">
            <ShoppingCart className="w-6 h-6" /> Marchandise reçue
          </h3>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {panier.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
              <ShoppingCart className="w-12 h-12 mb-4 opacity-20" />
              <p className="font-medium">Liste vide</p>
              <p className="text-sm">Cliquez sur un produit pour l'ajouter.</p>
            </div>
          ) : (
            panier.map(item => (
              <div key={item.produitId} className="flex flex-col gap-2 p-3 border rounded-xl bg-background">
                <div className="flex justify-between items-start">
                  <span className="font-semibold text-sm">{item.nom}</span>
                  <button onClick={() => retirerDuPanier(item.produitId)} className="text-destructive hover:bg-destructive/10 p-1 rounded">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                
                <div className="flex items-center justify-between gap-2">
                  {/* Compteur quantité */}
                  <div className="flex items-center gap-2 bg-muted rounded-lg p-1">
                    <button onClick={() => incrementerQuantite(item.produitId, -1)} className="p-1 hover:bg-card rounded-md shadow-sm"><Minus className="w-4 h-4" /></button>
                    <Input 
                      type="text"
                      inputMode="decimal"
                      value={item.quantite}
                      onChange={(e) => definirQuantite(item.produitId, e.target.value)}
                      className="h-8 w-16 text-center font-bold text-sm tabular-nums px-1 bg-card border-0"
                    />
                    <button onClick={() => incrementerQuantite(item.produitId, 1)} className="p-1 hover:bg-card rounded-md shadow-sm"><Plus className="w-4 h-4" /></button>
                    <span className="text-xs text-muted-foreground ml-1">{item.unite}</span>
                  </div>
                  
                  {/* Saisie Prix */}
                  <div className="flex items-center gap-1">
                    <Input 
                      type="text"
                      inputMode="decimal"
                      value={item.prixUnitaire}
                      onChange={(e) => definirPrix(item.produitId, e.target.value)}
                      className="h-8 w-24 text-right text-sm tabular-nums font-bold"
                    />
                    <span className="text-xs font-bold">F</span>
                  </div>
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

          <div className="flex justify-between items-center mb-4">
            <span className="text-muted-foreground font-medium">Coût Total Achat</span>
            <span className="text-3xl font-extrabold tabular-nums text-primary">
              {isNaN(totalAchat) ? '0' : totalAchat.toLocaleString('fr-FR')} <span className="text-lg">F</span>
            </span>
          </div>
          
          <Button 
            className="w-full h-14 text-lg font-bold shadow-lg" 
            onClick={handleEnregistrer} 
            disabled={isProcessing || panier.length === 0}
          >
            {isProcessing ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
            Enregistrer l'approvisionnement
          </Button>
        </div>
      </div>
    </div>
  );
}