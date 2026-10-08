import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/auth/useAuth';
import { ventesApi } from '@/api/ventes';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

import {
  AlertCircle,
  Camera,
  CheckCircle,
  Clock3,
  Loader2,
  Package,
  QrCode,
  Search,
  ShoppingBag,
  User,
  X,
  XCircle,
} from 'lucide-react';

import { Html5Qrcode } from 'html5-qrcode';
import { STATUT_VENTE } from '@/constants/enums';
import { VentesEnAttenteList } from '@/features/ventes/components/VentesEnAttenteList';

function messageErreurCamera(err) {
  const brut =
    typeof err === 'string'
      ? err
      : err?.message || err?.name || '';

  if (/notallowederror|permission/i.test(brut)) {
    return 'Autorisation caméra refusée. Autorisez la caméra dans votre navigateur.';
  }

  if (/notfounderror/i.test(brut)) {
    return 'Aucune caméra détectée sur cet appareil.';
  }

  if (/notreadableerror/i.test(brut)) {
    return 'La caméra est déjà utilisée par une autre application.';
  }

  return "Impossible d'activer la caméra.";
}

function getStatutConfig(statut) {
  switch (statut) {
    case STATUT_VENTE.PAYEE:
      return {
        label: 'À remettre',
        icon: Clock3,
        className:
          'border-warning/30 bg-warning/10 text-warning',
      };

    case STATUT_VENTE.LIVREE:
      return {
        label: 'Remise effectuée',
        icon: CheckCircle,
        className:
          'border-success/30 bg-success/10 text-success',
      };

    case STATUT_VENTE.ANNULEE:
      return {
        label: 'Annulée',
        icon: XCircle,
        className:
          'border-destructive/30 bg-destructive/10 text-destructive',
      };

    default:
      return {
        label: String(statut || 'Inconnu').replace('_', ' '),
        icon: AlertCircle,
        className:
          'border-border bg-muted text-muted-foreground',
      };
  }
}

function formatDate(value) {
  if (!value) {
    return 'Date inconnue';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleString('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export default function VendeurPage() {
  const { token } = useAuth();

  const [vue, setVue] = useState('scan');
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
      if (resetTimeoutRef.current) {
        clearTimeout(resetTimeoutRef.current);
      }
    };
  }, []);

  const nettoyerVente = () => {
    setVente(null);
    setError(null);
    setSearchNumero('');
  };

  const chercherVente = async (numero) => {
    const numeroNormalise = String(numero || '')
      .trim()
      .toUpperCase();

    if (!numeroNormalise || loading) {
      return;
    }

    setLoading(true);
    setError(null);
    setVente(null);

    try {
      const data = await ventesApi.getByNumero(
        numeroNormalise,
        token
      );

      setVente(data);
    } catch (err) {
      setError(
        err?.message ||
          'Ticket introuvable. Vérifiez le numéro saisi.'
      );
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
    setVente(null);
    setIsScanning(true);
  };

  const arreterScan = () => {
    setIsScanning(false);
  };

  useEffect(() => {
    if (!isScanning) {
      return undefined;
    }

    let isCurrent = true;

    const scanner = new Html5Qrcode('reader');
    scannerRef.current = scanner;

    scanner
      .start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: {
            width: 250,
            height: 250,
          },
          aspectRatio: 1,
        },
        (decodedText) => {
          if (!isCurrent) {
            return;
          }

          const numero = decodedText.trim().toUpperCase();

          if (!numero) {
            setError('QR Code invalide.');
            return;
          }

          setIsScanning(false);
          chercherVente(numero);
        },
        () => {}
      )
      .catch((err) => {
        if (!isCurrent) {
          return;
        }

        console.error(err);
        setError(messageErreurCamera(err));
        setIsScanning(false);
      });

    return () => {
      isCurrent = false;

      const activeScanner = scannerRef.current;
      scannerRef.current = null;

      if (activeScanner) {
        activeScanner
          .stop()
          .then(() => activeScanner.clear())
          .catch(() => {});
      }
    };
  }, [isScanning]);

  const handleSelectionListe = (selectedVente) => {
    setVente(selectedVente);
    setVue('scan');
    setError(null);
    setSearchNumero('');
  };

  const handleValiderRemise = async () => {
    if (!vente || isDelivering) {
      return;
    }

    setIsDelivering(true);
    setError(null);

    try {
      const updatedVente = await ventesApi.livrer(
        vente.id,
        token
      );

      setVente(updatedVente);

      resetTimeoutRef.current = setTimeout(() => {
        setVente(null);
        setError(null);
      }, 2500);
    } catch (err) {
      setError(
        err?.message ||
          'Erreur lors de la validation de la remise.'
      );
    } finally {
      setIsDelivering(false);
    }
  };

  const rechercheBloquee =
    loading ||
    isScanning ||
    isDelivering;

  const statutConfig = vente
    ? getStatutConfig(vente.statut)
    : null;

  const StatutIcon = statutConfig?.icon;

  return (
    <div className="w-full max-w-4xl mx-auto px-3 sm:px-4 lg:px-6 py-4 sm:py-6">
      <div className="space-y-6">

        {/* =====================================================
            EN-TÊTE
        ===================================================== */}

        <div className="text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-sm">
            <ShoppingBag className="h-7 w-7" />
          </div>

          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Remise des produits
          </h1>

          <p className="mx-auto mt-2 max-w-xl text-sm sm:text-base text-muted-foreground">
            Scannez le QR Code du client, saisissez son numéro de
            ticket ou sélectionnez directement une vente en attente.
          </p>
        </div>

        {/* =====================================================
            NAVIGATION DES VUES
        ===================================================== */}

        <div className="mx-auto w-full max-w-md rounded-2xl border bg-muted/70 p-1.5 shadow-sm">
          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => setVue('scan')}
              className={`
                flex items-center justify-center gap-2
                rounded-xl px-4 py-3
                text-sm font-bold
                transition-all duration-200
                touch-manipulation
                active:scale-[0.98]
                ${
                  vue === 'scan'
                    ? 'bg-card text-primary shadow-sm'
                    : 'text-muted-foreground hover:bg-card/70 hover:text-foreground'
                }
              `}
            >
              <QrCode className="h-4 w-4" />
              Scanner
            </button>

            <button
              type="button"
              onClick={() => {
                arreterScan();
                setVue('liste');
              }}
              className={`
                flex items-center justify-center gap-2
                rounded-xl px-4 py-3
                text-sm font-bold
                transition-all duration-200
                touch-manipulation
                active:scale-[0.98]
                ${
                  vue === 'liste'
                    ? 'bg-card text-primary shadow-sm'
                    : 'text-muted-foreground hover:bg-card/70 hover:text-foreground'
                }
              `}
            >
              <Clock3 className="h-4 w-4" />
              Liste d'attente
            </button>
          </div>
        </div>

        {/* =====================================================
            MODE LISTE
        ===================================================== */}

        {vue === 'liste' ? (
          <Card className="overflow-hidden rounded-3xl border shadow-md">
            <CardHeader className="border-b bg-muted/20">
              <CardTitle className="flex items-center gap-2">
                <Clock3 className="h-5 w-5 text-primary" />
                Ventes en attente
              </CardTitle>

              <CardDescription>
                Sélectionnez une vente pour afficher les produits
                à remettre.
              </CardDescription>
            </CardHeader>

            <CardContent className="p-3 sm:p-5">
              <VentesEnAttenteList
                onSelect={handleSelectionListe}
              />
            </CardContent>
          </Card>
        ) : (
          <>
            {/* =================================================
                ACTION SCAN
            ================================================= */}

            <Card
              className={`
                overflow-hidden
                rounded-3xl
                border
                shadow-md
                transition-all
                duration-300
                ${
                  isScanning
                    ? 'border-primary/40 shadow-lg'
                    : ''
                }
              `}
            >
              <CardContent className="p-4 sm:p-6">

                <Button
                  type="button"
                  onClick={() =>
                    isScanning
                      ? arreterScan()
                      : demarrerScan()
                  }
                  className={`
                    w-full
                    min-h-14
                    rounded-2xl
                    text-base sm:text-lg
                    font-bold
                    shadow-sm
                    transition-all
                    duration-200
                    active:scale-[0.98]
                    ${
                      isScanning
                        ? 'bg-destructive hover:bg-destructive/90'
                        : 'shadow-md hover:-translate-y-0.5 hover:shadow-lg'
                    }
                  `}
                  variant={
                    isScanning
                      ? 'destructive'
                      : 'default'
                  }
                  disabled={
                    !isScanning &&
                    (loading || isDelivering)
                  }
                >
                  {isScanning ? (
                    <>
                      <X className="mr-2 h-5 w-5" />
                      Arrêter la caméra
                    </>
                  ) : (
                    <>
                      <Camera className="mr-2 h-5 w-5" />
                      Scanner le QR Code
                    </>
                  )}
                </Button>

                {/* =================================================
                    CAMERA
                ================================================= */}

                {isScanning && (
                  <div className="mt-5 overflow-hidden rounded-2xl border-2 border-primary bg-black shadow-lg">
                    <div
                      id="reader"
                      className="min-h-[280px] w-full overflow-hidden"
                    />
                  </div>
                )}

                {/* =================================================
                    SÉPARATEUR
                ================================================= */}

                <div className="my-6 flex items-center gap-4">
                  <div className="h-px flex-1 bg-border" />

                  <span className="rounded-full border bg-background px-3 py-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    ou
                  </span>

                  <div className="h-px flex-1 bg-border" />
                </div>

                {/* =================================================
                    RECHERCHE MANUELLE
                ================================================= */}

                <form
                  onSubmit={handleSearch}
                  className="space-y-3"
                >
                  <label
                    htmlFor="numero-ticket"
                    className="text-sm font-bold"
                  >
                    Numéro du ticket
                  </label>

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />

                      <Input
                        id="numero-ticket"
                        placeholder="Ex. CMD-2026-00125"
                        className="
                          h-14
                          rounded-xl
                          border-2
                          bg-background
                          pl-11
                          font-mono
                          text-base sm:text-lg
                          uppercase
                          tracking-wider
                          transition-all
                          focus-visible:border-primary
                        "
                        value={searchNumero}
                        onChange={(e) =>
                          setSearchNumero(
                            e.target.value.toUpperCase()
                          )
                        }
                        disabled={rechercheBloquee}
                        autoComplete="off"
                        autoCapitalize="characters"
                        spellCheck={false}
                      />
                    </div>

                    <Button
                      type="submit"
                      className="
                        h-14
                        w-full
                        rounded-xl
                        px-7
                        font-bold
                        sm:w-auto
                        touch-manipulation
                        active:scale-[0.98]
                      "
                      disabled={
                        rechercheBloquee ||
                        !searchNumero.trim()
                      }
                    >
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                          Recherche...
                        </>
                      ) : (
                        <>
                          <Search className="mr-2 h-5 w-5" />
                          Chercher
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </>
        )}

        {/* =====================================================
            ERREUR
        ===================================================== */}

        {error && (
          <Card className="overflow-hidden rounded-2xl border-destructive/30 bg-destructive/5 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-start gap-3 text-destructive">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-destructive/10">
                  <AlertCircle className="h-5 w-5" />
                </div>

                <div className="min-w-0">
                  <p className="font-bold">
                    Impossible de poursuivre
                  </p>

                  <p className="mt-1 break-words text-sm">
                    {error}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* =====================================================
            TICKET
        ===================================================== */}

        {vente && (
          <Card
            className="
              overflow-hidden
              rounded-3xl
              border
              shadow-xl
              animate-[vendeurSlideUp_0.45s_ease-out]
            "
          >
            {/* Barre supérieure */}
            <div className="h-1.5 bg-primary" />

            <CardHeader className="border-b bg-card p-4 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">

                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">
                    Ticket de vente
                  </p>

                  <CardTitle className="mt-1 break-all font-mono text-2xl sm:text-3xl">
                    {vente.numero}
                  </CardTitle>

                  <CardDescription className="mt-2">
                    {formatDate(vente.date)}
                  </CardDescription>
                </div>

                {statutConfig && StatutIcon && (
                  <Badge
                    variant="outline"
                    className={`
                      w-fit
                      shrink-0
                      gap-1.5
                      rounded-full
                      px-3
                      py-1.5
                      text-xs
                      font-bold
                      uppercase
                      ${statutConfig.className}
                    `}
                  >
                    <StatutIcon className="h-3.5 w-3.5" />
                    {statutConfig.label}
                  </Badge>
                )}
              </div>

              {/* Client */}
              {(vente.clientNom ||
                vente.clientPrenom ||
                vente.clientTelephone) && (
                <div className="mt-5 rounded-2xl border bg-muted/40 p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <User className="h-5 w-5" />
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                        Client
                      </p>

                      <p className="mt-1 font-semibold">
                        {[vente.clientPrenom, vente.clientNom]
                          .filter(Boolean)
                          .join(' ') || 'Client non renseigné'}
                      </p>

                      {vente.clientTelephone && (
                        <p className="mt-1 text-sm text-muted-foreground">
                          {vente.clientTelephone}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </CardHeader>

            {/* Produits */}
            <CardContent className="p-4 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-wide">
                    <Package className="h-4 w-4 text-primary" />
                    Produits à remettre
                  </h3>

                  <p className="mt-1 text-xs text-muted-foreground">
                    {vente.lignes?.length || 0} article(s)
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {(vente.lignes ?? []).map(
                  (ligne, index) => (
                    <div
                      key={
                        ligne.id ||
                        `${ligne.produit?.id || index}-${index}`
                      }
                      className="
                        group
                        rounded-2xl
                        border
                        bg-background
                        p-4
                        shadow-sm
                        transition-all
                        duration-200
                        hover:-translate-y-0.5
                        hover:border-primary/20
                        hover:shadow-md
                      "
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="break-words font-bold">
                            {ligne.produit?.nom || 'Produit'}
                          </p>

                          {ligne.produit?.categorie && (
                            <p className="mt-1 text-xs text-muted-foreground">
                              {ligne.produit.categorie}
                            </p>
                          )}

                          <Badge
                            variant="outline"
                            className="mt-2 text-[10px] uppercase"
                          >
                            {vente.type || 'Détail'}
                          </Badge>
                        </div>

                        <div className="shrink-0 rounded-2xl bg-primary/10 px-4 py-3 text-center">
                          <p className="text-2xl font-black tabular-nums text-primary">
                            {ligne.quantite}
                          </p>

                          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                            unité(s)
                          </p>
                        </div>
                      </div>
                    </div>
                  )
                )}
              </div>
            </CardContent>

            {/* Action */}
            <CardFooter className="border-t bg-muted/20 p-4 sm:p-6">
              {vente.statut === STATUT_VENTE.PAYEE ? (
                <Button
                  type="button"
                  className="
                    h-14
                    w-full
                    rounded-2xl
                    bg-success
                    text-base sm:text-lg
                    font-black
                    text-success-foreground
                    shadow-lg
                    transition-all
                    duration-200
                    hover:bg-success/90
                    hover:-translate-y-0.5
                    hover:shadow-xl
                    active:scale-[0.98]
                  "
                  onClick={handleValiderRemise}
                  disabled={isDelivering}
                >
                  {isDelivering ? (
                    <>
                      <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                      Validation en cours...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="mr-2 h-6 w-6" />
                      Valider la remise au client
                    </>
                  )}
                </Button>
              ) : vente.statut === STATUT_VENTE.LIVREE ? (
                <div className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border border-success/20 bg-success/10 px-4 py-5 text-center text-success">
                  <CheckCircle className="h-8 w-8" />

                  <p className="font-black">
                    Produits remis avec succès
                  </p>

                  <p className="text-sm text-success/80">
                    La vente a bien été clôturée.
                  </p>
                </div>
              ) : (
                <div className="flex w-full flex-col items-center justify-center gap-2 rounded-2xl border border-destructive/20 bg-destructive/10 px-4 py-5 text-center text-destructive">
                  <XCircle className="h-8 w-8" />

                  <p className="font-black">
                    Cette vente ne peut pas être remise
                  </p>

                  <p className="text-sm text-destructive/80">
                    Statut actuel : {statutConfig?.label || vente.statut}
                  </p>
                </div>
              )}
            </CardFooter>
          </Card>
        )}

        {/* =====================================================
            ÉTAT INITIAL
        ===================================================== */}

        {!vente &&
          !error &&
          !loading &&
          vue === 'scan' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Card className="rounded-2xl border shadow-sm">
                <CardContent className="flex items-start gap-4 p-5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <QrCode className="h-5 w-5" />
                  </div>

                  <div>
                    <p className="font-bold">
                      Scan rapide
                    </p>

                    <p className="mt-1 text-sm text-muted-foreground">
                      Scannez directement le QR Code affiché
                      sur le ticket client.
                    </p>
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-2xl border shadow-sm">
                <CardContent className="flex items-start gap-4 p-5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-success/10 text-success">
                    <CheckCircle className="h-5 w-5" />
                  </div>

                  <div>
                    <p className="font-bold">
                      Remise sécurisée
                    </p>

                    <p className="mt-1 text-sm text-muted-foreground">
                      Vérifiez la vente avant de confirmer la
                      remise au client.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
      </div>

      <style>{`
        @keyframes vendeurSlideUp {
          from {
            opacity: 0;
            transform: translateY(14px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
            scroll-behavior: auto !important;
          }
        }
      `}</style>
    </div>
  );
}