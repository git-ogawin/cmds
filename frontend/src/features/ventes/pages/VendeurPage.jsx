import { useState, useRef, useEffect } from 'react';
import { useAuth } from '@/auth/useAuth';
import { ventesApi } from '@/api/ventes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Search, Package, CheckCircle, Loader2, AlertCircle, XCircle, Camera, X } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { STATUT_VENTE } from '@/constants/enums';
import { VentesEnAttenteList } from '@/features/ventes/components/VentesEnAttenteList';

function messageErreurCamera(err) {
  const brut = typeof err === 'string' ? err : err?.message || err?.name || '';
  if (/notallowederror|permission/i.test(brut)) return 'Autorisation caméra refusée.';
  if (/notfounderror/i.test(brut)) return 'Aucune caméra détectée.';
  if (/notreadableerror/i.test(brut)) return 'Caméra déjà utilisée.';
  return "Impossible d'activer la caméra.";
}

export default function VendeurPage() {
  const { token } = useAuth();
  const [vue, setVue] = useState('scan'); // 'scan' | 'liste'
  const [searchNumero, setSearchNumero] = useState('');
  const [vente, setVente] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isDelivering, setIsDelivering] = useState(false);

  const [isScanning, setIsScanning] = useState(false);
  const scannerRef = useRef(null);
  const resetTimeoutRef = useRef(null);

  useEffect(() => {
    return () => {
      if (resetTimeoutRef.current) clearTimeout(resetTimeoutRef.current);
    };
  }, []);

  const chercherVente = async (numero) => {
    if (!numero.trim() || loading) return;
    setLoading(true);
    setError(null);
    setVente(null);

    try {
      const data = await ventesApi.getByNumero(numero.trim().toUpperCase(), token);
      setVente(data);
    } catch (err) {
      setError(err.message || 'Ticket introuvable. Vérifiez le numéro.');
    } finally {
      setLoading(false);
      setSearchNumero('');
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    chercherVente(searchNumero);
  };

  const demarrerScan = () => {
    setError(null);
    setIsScanning(true);
  };

  useEffect(() => {
    if (!isScanning) return;

    let isCurrent = true;
    const scanner = new Html5Qrcode('reader');
    scannerRef.current = scanner;

    scanner
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
          if (!isCurrent) return;
          const numero = decodedText.trim().toUpperCase();
          if (!numero) {
            setError('QR Code invalide');
            return;
          }
          setIsScanning(false);
          chercherVente(numero);
        },
        () => {}
      )
      .catch((err) => {
        console.error(err);
        setError(messageErreurCamera(err));
        setIsScanning(false);
      });

    return () => {
      isCurrent = false;
      const activeScanner = scannerRef.current;
      scannerRef.current = null;
      if (activeScanner) {
        activeScanner.stop().then(() => activeScanner.clear()).catch(() => {});
      }
    };
  }, [isScanning]);

  const handleValiderRemise = async () => {
    if (!vente) return;
    setIsDelivering(true);
    try {
      const updatedVente = await ventesApi.livrer(vente.id, token);
      setVente(updatedVente);

      resetTimeoutRef.current = setTimeout(() => {
        setVente(null);
        setError(null);
      }, 2000);
    } catch (err) {
      setError(err.message || 'Erreur lors de la validation.');
    } finally {
      setIsDelivering(false);
    }
  };

  const rechercheBloquee = loading || isScanning || isDelivering;

  return (
    <div className="flex flex-col items-center space-y-6 max-w-2xl mx-auto py-4">
      
      <div className="text-center w-full">
        <h2 className="text-2xl font-bold tracking-tight">Remise des Produits</h2>
        <p className="text-muted-foreground">Scannez le QR Code du client ou sélectionnez dans la liste.</p>
      </div>

      {/* Toggle Vues (Scan / Liste) */}
      <div className="flex items-center gap-1 bg-muted p-1 rounded-xl border w-full max-w-xs">
        <button onClick={() => setVue('scan')} className={`flex-1 px-4 py-2 text-sm font-semibold rounded-lg transition-all ${vue === 'scan' ? 'bg-card shadow-sm text-primary' : 'text-muted-foreground'}`}>Scanner</button>
        <button onClick={() => setVue('liste')} className={`flex-1 px-4 py-2 text-sm font-semibold rounded-lg transition-all ${vue === 'liste' ? 'bg-card shadow-sm text-primary' : 'text-muted-foreground'}`}>Liste d'attente</button>
      </div>

      {vue === 'liste' ? (
        <div className="w-full">
          <VentesEnAttenteList onSelect={(v) => { setVente(v); setVue('scan'); }} />
        </div>
      ) : (
        <>
          {/* Bouton Scanner avec la caméra */}
          <Button
            onClick={() => (isScanning ? setIsScanning(false) : demarrerScan())}
            className="w-full h-14 text-lg gap-2"
            variant={isScanning ? 'destructive' : 'default'}
            disabled={!isScanning && (loading || isDelivering)}
          >
            {isScanning ? (
              <><X className="w-5 h-5" /> Arrêter la caméra</>
            ) : (
              <><Camera className="w-5 h-5" /> Scanner le QR Code</>
            )}
          </Button>

          {/* Zone d'affichage de la caméra */}
          {isScanning && (
            <div className="w-full overflow-hidden rounded-xl border-2 border-primary shadow-lg">
              <div id="reader" className="w-full"></div>
            </div>
          )}

          {/* Séparateur "OU" */}
          <div className="flex items-center gap-4 w-full">
            <div className="h-px bg-border flex-1"></div>
            <span className="text-muted-foreground text-sm">OU</span>
            <div className="h-px bg-border flex-1"></div>
          </div>

          {/* Barre de recherche manuelle */}
          <form onSubmit={handleSearch} className="flex w-full gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                placeholder="Tapez le numéro du ticket..."
                className="pl-10 h-14 text-lg font-mono uppercase tracking-wider border-2 focus-visible:border-primary"
                value={searchNumero}
                onChange={(e) => setSearchNumero(e.target.value.toUpperCase())}
                disabled={rechercheBloquee}
                autoComplete="off"
              />
            </div>
            <Button type="submit" size="lg" className="h-14 px-8 text-base" disabled={rechercheBloquee || !searchNumero.trim()}>
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Chercher'}
            </Button>
          </form>
        </>
      )}

      {/* Zone d'erreur */}
      {error && (
        <Card className="w-full border-destructive/50 bg-destructive/10 animate-fade-in">
          <CardContent className="p-4 flex items-center gap-3 text-destructive">
            <AlertCircle className="w-6 h-6 flex-shrink-0" />
            <p className="font-medium">{error}</p>
          </CardContent>
        </Card>
      )}

      {/* Affichage du Ticket trouvé */}
      {vente && (
        <Card className="w-full shadow-xl animate-slide-up">
          <CardHeader className="border-b pb-4">
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-xl font-mono">{vente.numero}</CardTitle>
                <CardDescription>
                  {new Date(vente.date).toLocaleString('fr-FR')}
                </CardDescription>
              </div>
              <Badge
                variant={vente.statut === STATUT_VENTE.PAYEE ? 'secondary' : vente.statut === STATUT_VENTE.LIVREE ? 'success' : 'destructive'}
                className={`uppercase text-sm px-3 py-1 ${vente.statut === STATUT_VENTE.LIVREE ? 'bg-success/10 text-success border-success/20' : ''}`}
              >
                {vente.statut === STATUT_VENTE.PAYEE ? 'À remettre' : vente.statut === STATUT_VENTE.LIVREE ? 'Remise effectuée' : 'Annulée'}
              </Badge>
            </div>

            {(vente.clientNom || vente.clientPrenom) && (
              <div className="mt-3 text-sm text-muted-foreground bg-muted/50 p-2 rounded-md">
                Client : <span className="font-medium text-foreground">{vente.clientPrenom} {vente.clientNom}</span>
                {vente.clientTelephone && <span> ({vente.clientTelephone})</span>}
              </div>
            )}
          </CardHeader>

          <CardContent className="p-4">
            <h3 className="font-semibold flex items-center gap-2 mb-3 text-muted-foreground uppercase text-sm"><Package className="w-4 h-4" /> Produits à remettre</h3>
            <div className="space-y-2">
              {(vente.lignes ?? []).map((ligne, index) => (
                <div key={index} className="flex justify-between items-center p-4 bg-muted rounded-lg">
                  <div>
                    <p className="font-semibold text-base">{ligne.produit.nom}</p>
                    <p className="text-xs text-muted-foreground uppercase mt-1">{ligne.type}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-extrabold text-xl tabular-nums text-primary">{ligne.quantite}</p>
                    <p className="text-xs text-muted-foreground">unité(s)</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>

          <CardFooter className="p-4 border-t">
            {vente.statut === STATUT_VENTE.PAYEE ? (
              <Button
                className="w-full h-16 text-xl font-bold bg-success hover:bg-success/90 text-success-foreground"
                onClick={handleValiderRemise}
                disabled={isDelivering}
              >
                {isDelivering ? <Loader2 className="w-6 h-6 animate-spin mr-2" /> : <CheckCircle className="w-6 h-6 mr-2" />}
                Valider la remise au client
              </Button>
            ) : vente.statut === STATUT_VENTE.LIVREE ? (
              <div className="w-full text-center text-success font-bold text-lg flex items-center justify-center gap-2 py-4">
                <CheckCircle className="w-6 h-6" /> Produits remis avec succès !
              </div>
            ) : (
              <div className="w-full text-center text-destructive font-medium flex items-center justify-center gap-2 py-4">
                <XCircle className="w-6 h-6" /> Cette vente a été annulée.
              </div>
            )}
          </CardFooter>
        </Card>
      )}
    </div>
  );
}