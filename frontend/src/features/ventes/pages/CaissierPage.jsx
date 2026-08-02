import { useState, useMemo } from 'react';
import { useAuth } from '@/auth/useAuth';
import { ROLES } from '@/auth/roles';
import { useProduits } from '@/features/produits/hooks/useProduits';
import { ventesApi } from '@/api/ventes';
import { genererTicketCaisse } from '@/utils/ticketGenerator';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Search, ShoppingCart, Plus, Minus, Loader2, CheckCircle, Printer, X, AlertCircle } from 'lucide-react';
import { VentesEnAttenteList } from '../components/VentesEnAttenteList';
import { normaliserDecimal } from '@/utils/format';

export default function CaissierPage() {
  const { user, token } = useAuth();
  const magasinId = user?.magasin?.id || user?.magasinId;
  const { produits, loading, refetch } = useProduits(magasinId);
  
  const [vue, setVue] = useState('caisse'); // 'caisse' | 'attente'
  const [typeVente, setTypeVente] = useState('detail');
  const [searchTerm, setSearchTerm] = useState('');
  const [panier, setPanier] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastVente, setLastVente] = useState(null);
  const [clientInfo, setClientInfo] = useState({ nom: '', prenom: '', telephone: '' });
  const [error, setError] = useState(null);
  const [telError, setTelError] = useState(''); 
  const [venteEnEdition, setVenteEnEdition] = useState(null); // null = nouvelle vente

  const canEditPrice = user?.roles?.includes(ROLES.ADMIN) || user?.roles?.includes(ROLES.GERANT);

  const filteredProduits = useMemo(() => {
    return produits.filter(p => p.nom.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [produits, searchTerm]);

  const totalPanier = useMemo(() => {
    return panier.reduce((sum, item) => {
      const qte = parseFloat(item.quantite) || 0;
      const prix = parseFloat(item.prixUnitaire) || 0;
      return sum + (qte * prix);
    }, 0);
  }, [panier]);

  const ajouterAuPanier = (produit) => {
    setError(null);
    setPanier(prev => {
      const existing = prev.find(p => p.produitId === produit.id && p.type === typeVente);
      if (existing) {
        return prev.map(p => 
          p.produitId === produit.id && p.type === typeVente 
            ? { ...p, quantite: String((parseFloat(p.quantite) || 0) + 1) } 
            : p
        );
      }
      const prix = typeVente === 'detail' ? produit.prixVenteDetail : produit.prixVenteGros;
      const nouvelItem = {
        produitId: produit.id,
        nom: produit.nom,
        quantite: '1',
        prixUnitaire: prix,
        unite: typeVente === 'detail' ? produit.uniteDetail : produit.uniteGros,
        type: typeVente
      };
      return [nouvelItem, ...prev];
    });
  };

  const incrementerQuantite = (produitId, type, delta) => {
    setPanier(prev => prev.map(p => {
      if (p.produitId === produitId && p.type === type) {
        let current = parseFloat(p.quantite) || 0;
        let newQte = current + delta;
        if (newQte < 0.01) newQte = 0.01;
        return { ...p, quantite: String(newQte) };
      }
      return p;
    }));
  };

  const definirQuantiteManuelle = (produitId, type, value) => {
    const cleanValue = normaliserDecimal(value);
    setPanier(prev => prev.map(p => 
      (p.produitId === produitId && p.type === type) ? { ...p, quantite: cleanValue } : p
    ));
  };

  const definirPrixManuel = (produitId, type, value) => {
    const cleanValue = normaliserDecimal(value);
    setPanier(prev => prev.map(p => 
      (p.produitId === produitId && p.type === type) ? { ...p, prixUnitaire: cleanValue } : p
    ));
  };

  const retirerDuPanier = (produitId, type) => {
    setPanier(prev => prev.filter(p => !(p.produitId === produitId && p.type === type)));
  };

  const handleEncaisser = async () => {
    if (panier.length === 0) return;
    setError(null);
    setIsProcessing(true);
    
    try {
      if (!magasinId) {
        setError("Erreur : Aucun magasin n'est assigné à ce caissier.");
        setIsProcessing(false);
        return;
      }

      const lignesPayload = panier.map(p => ({
        produitId: p.produitId,
        quantite: String(parseFloat(p.quantite) || 0),
        prixUnitaire: String(parseFloat(p.prixUnitaire) || 0),
        type: p.type
      }));

      let response;
      if (venteEnEdition) {
        response = await ventesApi.update(venteEnEdition.id, { lignes: lignesPayload }, token);
      } else {
        response = await ventesApi.create({ 
          magasinId, 
          type: typeVente, 
          lignes: lignesPayload,
          clientNom: clientInfo.nom,
          clientPrenom: clientInfo.prenom,
          clientTelephone: clientInfo.telephone
        }, token);
      }

      setLastVente(response);
      setPanier([]);
      setClientInfo({ nom: '', prenom: '', telephone: '' });
      setVenteEnEdition(null);
      setVue('caisse');
    } catch (err) {
      setError(err.message || "Erreur lors de l'encaissement.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleImprimerTicket = async () => {
    if (!lastVente) return;
    
    const ticketData = {
      ...lastVente,
      magasin: { nom: user?.magasin?.nom || "Magasin", adresse: "" },
      caissier: { prenom: user?.prenom, nom: user?.nom },
      ligneVentes: lastVente.lignes.map(l => ({
        produit: l.produit,
        prixUnitaire: parseFloat(l.prixUnitaire),
        quantite: parseFloat(l.quantite)
      })),
      montantTotal: parseFloat(lastVente.montantTotal)
    };
    
    await genererTicketCaisse(ticketData);
    setLastVente(null);
  };

  function chargerVentePourEdition(vente) {
    if (panier.length > 0 && !venteEnEdition && !window.confirm('Le panier en cours sera remplacé, continuer ?')) {
      return;
    }
    const nouveauPanier = vente.lignes.map((l) => {
      const produitCatalogue = produits.find((p) => p.id === l.produit.id);
      return {
        produitId: l.produit.id,
        nom: l.produit.nom,
        quantite: String(l.quantite),
        prixUnitaire: l.prixUnitaire,
        unite: l.type === 'gros' ? produitCatalogue?.uniteGros : produitCatalogue?.uniteDetail,
        type: l.type,
      };
    });
    setPanier(nouveauPanier);
    setVenteEnEdition({ id: vente.id, numero: vente.numero });
    setVue('caisse');
  }

 const validatePhone = (phone) => {
    if (!phone) return true; // optionnel
    return /^01\d{8}$/.test(phone);
  };
 

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-8rem)]">
      
      {/* COLONNE GAUCHE */}
      <div className="flex-1 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl font-bold tracking-tight">Point de Vente</h2>
          
          {/* Toggle Vues (Caisse / Attente) */}
          <div className="flex items-center gap-1 bg-muted p-1 rounded-xl border">
            <button 
              onClick={() => { setVue('caisse'); setVenteEnEdition(null); setPanier([]); }} 
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${vue === 'caisse' ? 'bg-card shadow-sm text-primary' : 'text-muted-foreground'}`}
            >Nouvelle vente</button>
            <button 
              onClick={() => setVue('attente')} 
              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${vue === 'attente' ? 'bg-card shadow-sm text-primary' : 'text-muted-foreground'}`}
            >En attente</button>
          </div>
        </div>

        {vue === 'attente' ? (
          <VentesEnAttenteList onAnnuler={() => {}} onModifier={chargerVentePourEdition} />
        ) : (
          <>
            <div className="flex items-center gap-1 bg-muted p-1 rounded-xl border w-fit">
              <button onClick={() => setTypeVente('detail')} className={`px-6 py-2 text-sm font-semibold rounded-lg transition-all ${typeVente === 'detail' ? 'bg-card shadow-sm text-primary' : 'text-muted-foreground'}`}>Détail</button>
              <button onClick={() => setTypeVente('gros')} className={`px-6 py-2 text-sm font-semibold rounded-lg transition-all ${typeVente === 'gros' ? 'bg-card shadow-sm text-primary' : 'text-muted-foreground'}`}>Gros</button>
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
              <Input placeholder="Rechercher un produit..." className="pl-10 h-12 text-base bg-card" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>

            <div className="flex-1 overflow-y-auto pr-2 pb-4">
              {loading ? (
                <div className="flex justify-center p-8"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredProduits.map(produit => {
                    const stockGros = parseFloat(produit.stockQuantite || 0);
                    const equivalence = parseFloat(produit.equivalence) || 1;
                    const stockAffiche = typeVente === 'detail' ? stockGros * equivalence : stockGros;
                    const uniteAffichee = typeVente === 'detail' ? produit.uniteDetail : produit.uniteGros;
                    const enRupture = magasinId && stockGros <= 0;

                    return (
                      <button key={produit.id} onClick={() => ajouterAuPanier(produit)} disabled={enRupture} className={`flex flex-col justify-between p-4 border-2 rounded-xl transition-all text-left h-32 bg-card shadow-sm hover:shadow-md ${enRupture ? 'opacity-50 cursor-not-allowed border-muted' : 'hover:border-primary hover:bg-accent/50 border-border'}`}>
                        <div>
                          <span className="font-bold text-sm block leading-tight">{produit.nom}</span>
                          <span className="text-xs text-muted-foreground">{produit.categorie}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-primary font-extrabold text-lg">{parseFloat(typeVente === 'detail' ? produit.prixVenteDetail : produit.prixVenteGros).toLocaleString('fr-FR')} F</span>
                          {magasinId && <span className={`text-xs font-medium px-1.5 py-0.5 rounded ${enRupture ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground'}`}>{enRupture ? 'Rupture' : `Stock: ${stockAffiche.toLocaleString('fr-FR')} ${uniteAffichee || ''}`}</span>}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* COLONNE DROITE : PANIER */}
      <div className="w-full lg:w-[400px] flex flex-col bg-card border rounded-2xl shadow-xl overflow-hidden">
        <div className="p-5 border-b bg-primary/5">
          <h3 className="font-bold text-xl flex items-center gap-2 text-primary">
            <ShoppingCart className="w-6 h-6" /> {venteEnEdition ? `Modif. ${venteEnEdition.numero}` : 'Panier Client'}
          </h3>
          
          {!venteEnEdition && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Input placeholder="Prénom client" className="h-8 text-xs bg-background" value={clientInfo.prenom} onChange={(e) => setClientInfo({...clientInfo, prenom: e.target.value})} />
              <Input placeholder="Nom client" className="h-8 text-xs bg-background" value={clientInfo.nom} onChange={(e) => setClientInfo({...clientInfo, nom: e.target.value})} />
              <Input placeholder="Téléphone" className="h-8 text-xs bg-background col-span-2" pattern="01[0-9]{8}" maxLength="10" value={clientInfo.telephone} onChange={(e) => {setClientInfo({...clientInfo, telephone: e.target.value}); setForm({ ...form, telephone: v });
                if (!v) {
                  setTelError('');
                } else if (!validatePhone(v)) {
                  setTelError('Format invalide — 10 chiffres commençant par 01.');
                } else {
                  setTelError('');
                }}} />
            </div>
          )}
        </div>
          
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {panier.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
              <ShoppingCart className="w-12 h-12 mb-4 opacity-20" />
              <p className="font-medium">Panier vide</p>
            </div>
          ) : (
            panier.map(item => (
              <div key={`${item.produitId}-${item.type}`} className="flex flex-col gap-2 p-3 border rounded-xl bg-background">
                <div className="flex justify-between items-start">
                  <div className="flex flex-col gap-1">
                    <span className="font-semibold text-sm">{item.nom}</span>
                    <Badge variant={item.type === 'gros' ? 'secondary' : 'outline'} className="w-fit text-xs">{item.type === 'gros' ? 'Gros' : 'Détail'}</Badge>
                  </div>
                  <button onClick={() => retirerDuPanier(item.produitId, item.type)} className="text-destructive hover:bg-destructive/10 p-1 rounded"><X className="w-4 h-4" /></button>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 bg-muted rounded-lg p-1">
                    <button onClick={() => incrementerQuantite(item.produitId, item.type, -1)} className="p-1 hover:bg-card rounded-md shadow-sm"><Minus className="w-4 h-4" /></button>
                    <Input type="text" inputMode="decimal" value={item.quantite} onChange={(e) => definirQuantiteManuelle(item.produitId, item.type, e.target.value)} className="h-8 w-16 text-center font-bold text-sm tabular-nums px-1 bg-card border-0" />
                    <button onClick={() => incrementerQuantite(item.produitId, item.type, 1)} className="p-1 hover:bg-card rounded-md shadow-sm"><Plus className="w-4 h-4" /></button>
                    <span className="text-xs text-muted-foreground ml-1">{item.unite}</span>
                  </div>
                  {canEditPrice ? (
                    <div className="flex items-center gap-1">
                      <Input type="text" inputMode="decimal" value={item.prixUnitaire} onChange={(e) => definirPrixManuel(item.produitId, item.type, e.target.value)} className="h-8 w-24 text-right text-sm tabular-nums font-bold" />
                      <span className="text-xs font-bold">F</span>
                    </div>
                  ) : (
                    <div className="text-base font-bold tabular-nums text-right w-24">{parseFloat(item.prixUnitaire || 0).toLocaleString('fr-FR')} F</div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-5 border-t bg-card">
          {lastVente && (
            <div className="p-3 mb-3 border border-success rounded-xl bg-success/10 flex items-center justify-between">
              <div className="flex items-center gap-2 text-success font-medium">
                <CheckCircle className="w-5 h-5" /><span className="text-sm">Vente {lastVente.numero}</span>
              </div>
              <Button size="sm" variant="outline" onClick={handleImprimerTicket} className="gap-1 border-success text-success hover:bg-success/10"><Printer className="w-3 h-3" /> Imprimer</Button>
            </div>
          )}
          <div className="flex justify-between items-center mb-4">
            <span className="text-muted-foreground font-medium">Total à payer</span>
            <span className="text-3xl font-extrabold tabular-nums text-primary">{isNaN(totalPanier) ? '0' : totalPanier.toLocaleString('fr-FR')} <span className="text-lg">F</span></span>
          </div>
          <Button className="w-full h-14 text-lg font-bold shadow-lg" onClick={handleEncaisser} disabled={isProcessing || panier.length === 0}>
            {isProcessing ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
            {venteEnEdition ? `Enregistrer (${venteEnEdition.numero})` : 'Encaisser la vente'}
          </Button>
        </div>
      </div>
    </div>
  );
}