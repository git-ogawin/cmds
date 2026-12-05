import { useMemo, useState } from 'react';

import { useAuth } from '@/auth/useAuth';
import { ROLES } from '@/auth/roles';
import { useProduits } from '@/features/produits/hooks/useProduits';
import { ventesApi } from '@/api/ventes';
import { genererTicketCaisse } from '@/utils/ticketGenerator';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Loader2,
  CheckCircle,
  Printer,
  X,
  AlertCircle,
  Package,
  User,
  Phone,
  ArrowRight,
} from 'lucide-react';

import { VentesEnAttenteList } from '../components/VentesEnAttenteList';
import { normaliserDecimal } from '@/utils/format';

function normaliserRecherche(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function formaterPrix(value) {
  const nombre = Number(value);

  if (!Number.isFinite(nombre)) {
    return '0';
  }

  return nombre.toLocaleString('fr-FR');
}

function formaterEquivalence(produit) {
  const equivalence = Number(produit?.equivalence);

  const uniteDetail =
    produit?.uniteDetail || 'unité détail';

  const uniteGros =
    produit?.uniteGros || 'unité gros';

  if (
    Number.isFinite(equivalence) &&
    equivalence > 0
  ) {
    return `${equivalence} ${uniteDetail}`;
  }

  return `${uniteGros} / ${uniteDetail}`;
}

export default function CaissierPage() {
  const { user, token } = useAuth();

  const magasinId =
    user?.magasin?.id ||
    user?.magasinId;

  const {
    produits,
    loading,
  } = useProduits(magasinId);

  const [vue, setVue] =
    useState('caisse');

  const [typeVente, setTypeVente] =
    useState('detail');

  const [searchTerm, setSearchTerm] =
    useState('');

  const [panier, setPanier] =
    useState([]);

  const [isProcessing, setIsProcessing] =
    useState(false);

  const [lastVente, setLastVente] =
    useState(null);

  const [clientInfo, setClientInfo] =
    useState({
      nom: '',
      prenom: '',
      telephone: '',
    });

  const [clientInfoOuvert, setClientInfoOuvert] = useState(false);

  const [articlesOuverts, setArticlesOuverts] = useState(() => new Set());
  const [error, setError] =
    useState(null);

  const [telError, setTelError] =
    useState('');

  const [venteEnEdition, setVenteEnEdition] =
    useState(null);

  const canEditPrice =
    user?.roles?.includes(
      ROLES.ADMIN
    ) ||
    user?.roles?.includes(
      ROLES.GERANT
    );

  /*
   * =========================================================
   * RECHERCHE PRODUITS
   * Nom + catégorie
   * =========================================================
   */
  const filteredProduits =
    useMemo(() => {
      const recherche =
        normaliserRecherche(
          searchTerm
        );

      if (!recherche) {
        return produits;
      }

      return produits.filter(
        (produit) => {
          const nom =
            normaliserRecherche(
              produit?.nom
            );

          const categorie =
            normaliserRecherche(
              produit?.categorie
            );

          return (
            nom.includes(recherche) ||
            categorie.includes(
              recherche
            )
          );
        }
      );
    }, [
      produits,
      searchTerm,
    ]);

  /*
   * =========================================================
   * TOTAL PANIER
   * =========================================================
   */
  const totalPanier =
    useMemo(() => {
      return panier.reduce(
        (sum, item) => {
          const qte =
            parseFloat(
              item.quantite
            ) || 0;

          const prix =
            parseFloat(
              item.prixUnitaire
            ) || 0;

          return (
            sum + qte * prix
          );
        },
        0
      );
    }, [panier]);

  /*
   * =========================================================
   * VALIDATION TÉLÉPHONE
   * =========================================================
   */
  const validatePhone = (
    phone
  ) => {
    if (!phone) {
      return true;
    }

    return /^01\d{8}$/.test(
      phone
    );
  };

  /*
   * =========================================================
   * AJOUT PANIER
   * =========================================================
   */
  const ajouterAuPanier = (
    produit
  ) => {
    setError(null);

    setPanier((prev) => {
      const existing =
        prev.find(
          (p) =>
            p.produitId ===
              produit.id &&
            p.type === typeVente
        );

      if (existing) {
        return prev.map((p) =>
          p.produitId ===
              produit.id &&
            p.type === typeVente
            ? {
                ...p,
                quantite:
                  String(
                    (parseFloat(
                      p.quantite
                    ) || 0) + 1
                  ),
              }
            : p
        );
      }

      const prix =
        typeVente === 'detail'
          ? produit.prixVenteDetail
          : produit.prixVenteGros;

      const nouvelItem = {
        produitId:
          produit.id,

        nom:
          produit.nom,

        categorie:
          produit.categorie,

        equivalence:
          produit.equivalence,

        uniteDetail:
          produit.uniteDetail,

        uniteGros:
          produit.uniteGros,

        quantite:
          '1',

        prixUnitaire:
          prix,

        unite:
          typeVente === 'detail'
            ? produit.uniteDetail
            : produit.uniteGros,

        type:
          typeVente,
      };

      return [
        nouvelItem,
        ...prev,
      ];
    });
  };

  /*
   * =========================================================
   * QUANTITÉ
   * =========================================================
   */
  const incrementerQuantite = (
    produitId,
    type,
    delta
  ) => {
    setPanier((prev) =>
      prev.map((p) => {
        if (
          p.produitId ===
            produitId &&
          p.type === type
        ) {
          const current =
            parseFloat(
              p.quantite
            ) || 0;

          let newQte =
            current + delta;

          if (newQte < 0.01) {
            newQte = 0.01;
          }

          return {
            ...p,
            quantite:
              String(newQte),
          };
        }

        return p;
      })
    );
  };

  const definirQuantiteManuelle = (
    produitId,
    type,
    value
  ) => {
    const cleanValue =
      normaliserDecimal(
        value
      );

    setPanier((prev) =>
      prev.map((p) =>
        p.produitId ===
            produitId &&
          p.type === type
          ? {
              ...p,
              quantite:
                cleanValue,
            }
          : p
      )
    );
  };

  /*
   * =========================================================
   * PRIX
   * =========================================================
   */
  const definirPrixManuel = (
    produitId,
    type,
    value
  ) => {
    const cleanValue =
      normaliserDecimal(
        value
      );

    setPanier((prev) =>
      prev.map((p) =>
        p.produitId ===
            produitId &&
          p.type === type
          ? {
              ...p,
              prixUnitaire:
                cleanValue,
            }
          : p
      )
    );
  };

  /*
   * =========================================================
   * SUPPRESSION
   * =========================================================
   */
  const retirerDuPanier = (
    produitId,
    type
  ) => {
    setPanier((prev) =>
      prev.filter(
        (p) =>
          !(
            p.produitId ===
              produitId &&
            p.type === type
          )
      )
    );
  };

  /*
   * =========================================================
   * ENCAISSEMENT / ENREGISTREMENT
   * =========================================================
   */
  const handleEncaisser =
    async () => {
      if (
        panier.length === 0
      ) {
        return;
      }

      setError(null);
      setIsProcessing(true);

      try {
        if (!magasinId) {
          setError(
            "Erreur : Aucun magasin n'est assigné."
          );

          setIsProcessing(
            false
          );

          return;
        }

        if (
          clientInfo.telephone &&
          !validatePhone(
            clientInfo.telephone
          )
        ) {
          setError(
            'Le numéro de téléphone doit commencer par 01 et contenir exactement 10 chiffres.'
          );

          setIsProcessing(
            false
          );

          return;
        }

        const lignesPayload =
          panier.map((p) => ({
            produitId:
              p.produitId,

            quantite:
              String(
                parseFloat(
                  p.quantite
                ) || 0
              ),

            prixUnitaire:
              String(
                parseFloat(
                  p.prixUnitaire
                ) || 0
              ),

            type:
              p.type,
          }));

        let response;

        if (
          venteEnEdition
        ) {
          response =
            await ventesApi.update(
              venteEnEdition.id,
              {
                lignes:
                  lignesPayload,
              },
              token
            );
        } else {
          response =
            await ventesApi.create(
              {
                magasinId,

                type:
                  typeVente,

                lignes:
                  lignesPayload,

                clientNom:
                  clientInfo.nom,

                clientPrenom:
                  clientInfo.prenom,

                clientTelephone:
                  clientInfo.telephone,
              },
              token
            );
        }

        setLastVente(
          response
        );

        setPanier([]);

        setClientInfo({
          nom: '',
          prenom: '',
          telephone: '',
        });

        setTelError('');

        setVenteEnEdition(
          null
        );

        setVue('caisse');
      } catch (err) {
        setError(
          err?.message ||
            "Erreur lors de l'enregistrement."
        );
      } finally {
        setIsProcessing(
          false
        );
      }
    };

  /*
   * =========================================================
   * IMPRESSION
   * =========================================================
   */
  const handleImprimerTicket =
    async () => {
      if (!lastVente) {
        return;
      }

      const ticketData = {
        ...lastVente,

        caissier: {
          prenom:
            user?.prenom,
          nom:
            user?.nom,
        },

        ligneVentes:
          lastVente.lignes.map(
            (l) => ({
              produit:
                l.produit,

              categorie:
                l.produit.categorie,

              prixUnitaire:
                parseFloat(
                  l.prixUnitaire
                ),

              quantite:
                parseFloat(
                  l.quantite
                ),
            })
          ),

        montantTotal:
          parseFloat(
            lastVente.montantTotal
          ),
      };

      await genererTicketCaisse(
        ticketData
      );

      setLastVente(null);
    };

  /*
   * =========================================================
   * CHARGEMENT VENTE EN ÉDITION
   * =========================================================
   */
  function chargerVentePourEdition(
    vente
  ) {
    if (
      panier.length > 0 &&
      !venteEnEdition &&
      !window.confirm(
        'Le panier en cours sera remplacé, continuer ?'
      )
    ) {
      return;
    }

    const nouveauPanier =
      vente.lignes.map(
        (l) => {
          const produitCatalogue =
            produits.find(
              (p) =>
                p.id ===
                l.produit.id
            );

          return {
            produitId:
              l.produit.id,

            nom:
              l.produit.nom,

            categorie:
              l.produit
                .categorie,

            equivalence:
              produitCatalogue?.equivalence,

            uniteDetail:
              produitCatalogue?.uniteDetail,

            uniteGros:
              produitCatalogue?.uniteGros,

            quantite:
              String(
                l.quantite
              ),

            prixUnitaire:
              l.prixUnitaire,

            unite:
              l.type ===
              'gros'
                ? produitCatalogue?.uniteGros
                : produitCatalogue?.uniteDetail,

            type:
              l.type,
          };
        }
      );

    setPanier(
      nouveauPanier
    );

    setVenteEnEdition({
      id:
        vente.id,

      numero:
        vente.numero,
    });

    setVue(
      'caisse'
    );
  }

  return (
    <div className="
      flex
      w-full
      min-w-0
      flex-col
      gap-5
      pb-6
      lg:h-[calc(100vh-8rem)]
      lg:flex-row
      lg:gap-6
    ">

      {/* =====================================================
          COLONNE PRODUITS
      ===================================================== */}

      <div className="
        flex
        min-w-0
        flex-1
        flex-col
        gap-4
        lg:overflow-hidden
      ">

        {/* HEADER */}

        <div className="
          flex
          flex-col
          gap-4
          sm:flex-row
          sm:items-center
          sm:justify-between
        ">

          <div className="min-w-0">

            <div className="flex items-center gap-3">

              <div className="
                flex
                h-11
                w-11
                shrink-0
                items-center
                justify-center
                rounded-xl
                bg-primary/10
                text-primary
              ">
                <ShoppingCart className="h-5 w-5" />
              </div>

              <div className="min-w-0">

                <h2 className="
                  truncate
                  text-xl
                  font-black
                  tracking-tight
                  sm:text-2xl
                ">
                  Point de vente
                </h2>

                <p className="
                  text-xs
                  text-muted-foreground
                  sm:text-sm
                ">
                  Sélectionnez les produits
                  à ajouter à la vente.
                </p>

              </div>

            </div>

          </div>

          {/* VUES */}

          <div className="
            flex
            w-full
            rounded-xl
            border
            bg-muted
            p-1
            sm:w-auto
          ">

            <button
              type="button"
              onClick={() => {
                setVue(
                  'caisse'
                );

                setVenteEnEdition(
                  null
                );

                setPanier(
                  []
                );
              }}
              className={`
                min-h-10
                flex-1
                rounded-lg
                px-4
                text-sm
                font-semibold
                transition-all
                duration-200
                touch-manipulation
                sm:flex-none
                ${
                  vue ===
                  'caisse'
                    ? 'bg-card text-primary shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }
              `}
            >
              Nouvelle vente
            </button>

            <button
              type="button"
              onClick={() =>
                setVue(
                  'attente'
                )
              }
              className={`
                min-h-10
                flex-1
                rounded-lg
                px-4
                text-sm
                font-semibold
                transition-all
                duration-200
                touch-manipulation
                sm:flex-none
                ${
                  vue ===
                  'attente'
                    ? 'bg-card text-primary shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }
              `}
            >
              En attente
            </button>

          </div>

        </div>

        {vue ===
        'attente' ? (

          <div className="
            min-h-0
            flex-1
            overflow-y-auto
            overscroll-contain
          ">
            <VentesEnAttenteList
              statuts="commandee,payee"
              onAnnuler={() => {}}
              onModifier={
                chargerVentePourEdition
              }
            />
          </div>

        ) : (

          <>
            {/* TYPE DE VENTE */}

            <div className="
              flex
              w-fit
              rounded-xl
              border
              bg-muted
              p-1
            ">

              <button
                type="button"
                onClick={() =>
                  setTypeVente(
                    'detail'
                  )
                }
                className={`
                  min-h-10
                  rounded-lg
                  px-5
                  text-sm
                  font-semibold
                  transition-all
                  touch-manipulation
                  ${
                    typeVente ===
                    'detail'
                      ? 'bg-card text-primary shadow-sm'
                      : 'text-muted-foreground'
                  }
                `}
              >
                Détail
              </button>

              <button
                type="button"
                onClick={() =>
                  setTypeVente(
                    'gros'
                  )
                }
                className={`
                  min-h-10
                  rounded-lg
                  px-5
                  text-sm
                  font-semibold
                  transition-all
                  touch-manipulation
                  ${
                    typeVente ===
                    'gros'
                      ? 'bg-card text-primary shadow-sm'
                      : 'text-muted-foreground'
                  }
                `}
              >
                Gros
              </button>

            </div>

            {/* ERREUR */}

            {error && (
              <Card className="
                animate-[fadeInUp_.25s_ease-out]
                border-destructive/30
                bg-destructive/10
              ">
                <CardContent className="
                  flex
                  items-start
                  gap-2
                  p-3
                  text-sm
                  text-destructive
                ">
                  <AlertCircle className="
                    mt-0.5
                    h-4
                    w-4
                    shrink-0
                  " />

                  <span>
                    {error}
                  </span>
                </CardContent>
              </Card>
            )}

            {/* RECHERCHE */}

            <Card className="
              overflow-hidden
              border-primary/10
              shadow-sm
            ">

              <CardContent className="p-3 sm:p-4">

                <div className="relative">

                  <Search className="
                    pointer-events-none
                    absolute
                    left-3
                    top-1/2
                    h-5
                    w-5
                    -translate-y-1/2
                    text-muted-foreground
                  " />

                  <Input
                    value={
                      searchTerm
                    }
                    onChange={(e) =>
                      setSearchTerm(
                        e.target.value
                      )
                    }
                    placeholder="Rechercher par nom ou catégorie..."
                    className="
                      h-12
                      bg-background
                      pl-10
                      pr-4
                      text-base
                      shadow-sm
                      transition-all
                      focus:shadow-md
                    "
                  />

                </div>

                <div className="
                  mt-2
                  flex
                  items-center
                  justify-between
                  gap-2
                ">

                  <p className="
                    text-xs
                    text-muted-foreground
                  ">
                    {filteredProduits.length}{' '}
                    produit
                    {filteredProduits.length >
                    1
                      ? 's'
                      : ''}{' '}
                    disponible
                    {filteredProduits.length >
                    1
                      ? 's'
                      : ''}
                  </p>

                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() =>
                        setSearchTerm(
                          ''
                        )
                      }
                      className="
                        text-xs
                        font-medium
                        text-primary
                        hover:underline
                      "
                    >
                      Effacer
                    </button>
                  )}

                </div>

              </CardContent>
            </Card>

            {/* =================================================
                ZONE PRODUITS GLISSABLE
                ================================================= */}

           <div className="
              min-h-[240px]
              max-h-[45vh]
              flex-1
              overflow-y-auto
              overscroll-contain
              pr-1
              pb-24
              touch-pan-y
              [-webkit-overflow-scrolling:touch]
              lg:max-h-none
              lg:pb-4
            ">

              {loading ? (

                <div className="
                  flex
                  min-h-[300px]
                  items-center
                  justify-center
                ">
                  <Loader2 className="
                    h-8
                    w-8
                    animate-spin
                    text-primary
                  " />
                </div>

              ) : filteredProduits.length ===
                0 ? (

                <div className="
                  flex
                  min-h-[320px]
                  flex-col
                  items-center
                  justify-center
                  text-center
                  text-muted-foreground
                ">

                  <div className="
                    mb-4
                    flex
                    h-16
                    w-16
                    items-center
                    justify-center
                    rounded-2xl
                    bg-muted
                  ">
                    <Package className="
                      h-8
                      w-8
                      opacity-40
                    " />
                  </div>

                  <p className="font-semibold">
                    Aucun produit trouvé
                  </p>

                  <p className="
                    mt-1
                    max-w-sm
                    text-sm
                  ">
                    Aucun produit ne correspond
                    au nom ou à la catégorie
                    recherchée.
                  </p>

                </div>

              ) : (

                <div className="
                  grid
                  grid-cols-2
                  gap-3
                  sm:grid-cols-3
                  xl:grid-cols-4
                ">

                  {filteredProduits.map(
                    (
                      produit,
                      index
                    ) => {

                      const stockGros =
                        parseFloat(
                          produit.stockQuantite ||
                            0
                        );

                      const equivalence =
                        parseFloat(
                          produit.equivalence
                        ) || 1;

                      const stockAffiche =
                        typeVente ===
                        'detail'
                          ? stockGros *
                            equivalence
                          : stockGros;

                      const uniteAffichee =
                        typeVente ===
                        'detail'
                          ? produit.uniteDetail
                          : produit.uniteGros;

                      const prix =
                        typeVente ===
                        'detail'
                          ? produit.prixVenteDetail
                          : produit.prixVenteGros;

                      const enRupture =
                        Boolean(
                          magasinId
                        ) &&
                        stockGros <=
                          0;

                      return (
                        <button
                          type="button"
                          key={
                            produit.id
                          }
                          disabled={
                            enRupture
                          }
                          onClick={() =>
                            ajouterAuPanier(
                              produit
                            )
                          }
                          className={`
                            group
                            relative
                            flex
                            min-h-[190px]
                            touch-manipulation
                            select-none
                            flex-col
                            justify-between
                            overflow-hidden
                            rounded-2xl
                            border
                            bg-card
                            p-4
                            text-left
                            shadow-sm
                            transition-all
                            duration-300
                            focus-visible:outline-none
                            focus-visible:ring-2
                            focus-visible:ring-primary
                            active:scale-[0.96]
                            ${
                              enRupture
                                ? 'cursor-not-allowed opacity-50 border-muted'
                                : 'border-border hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl hover:bg-accent/20'
                            }
                          `}
                          style={{
                            animation:
                              `fadeInUp .4s ease-out ${index * 30}ms both`,
                          }}
                        >

                          {/* BARRE ACTIVE */}

                          <div className="
                            absolute
                            inset-x-0
                            top-0
                            h-1
                            bg-primary
                            opacity-0
                            transition-opacity
                            duration-300
                            group-hover:opacity-100
                          " />

                          {/* BADGE CATÉGORIE */}

                          <div className="
                            flex
                            items-start
                            justify-between
                            gap-2
                          ">

                            <span className="
                              inline-flex
                              max-w-[75%]
                              items-center
                              gap-1
                              truncate
                              rounded-full
                              bg-primary/10
                              px-2.5
                              py-1
                              text-[10px]
                              font-bold
                              text-primary
                            ">
                              {produit.categorie ||
                                'Sans catégorie'}
                            </span>

                            {!enRupture && (
                              <span className="
                                flex
                                h-8
                                w-8
                                shrink-0
                                items-center
                                justify-center
                                rounded-full
                                bg-primary/10
                                text-primary
                                transition-all
                                duration-300
                                group-hover:scale-110
                                group-hover:bg-primary
                                group-hover:text-primary-foreground
                                group-active:scale-90
                              ">
                                <Plus className="h-4 w-4" />
                              </span>
                            )}

                          </div>

                          {/* NOM */}

                          <div className="mt-3">

                            <h3 className="
                              line-clamp-2
                              text-base
                              font-black
                              leading-tight
                            ">
                              {produit.nom}
                            </h3>

                          </div>

                          {/* EQUIVALENCE */}

                          <div className="
                            mt-3
                            rounded-xl
                            bg-muted/60
                            px-3
                            py-2
                          ">



                            <p className="
                              mt-1
                              text-xs
                              font-semibold
                              leading-snug
                              text-foreground
                            ">
                              {formaterEquivalence(
                                produit
                              )}
                            </p>

                          </div>

                          {/* PRIX + STOCK */}

                          <div className="mt-4">

                            <div className="
                              flex
                              items-end
                              justify-between
                              gap-2
                            ">

                              <div className="min-w-0">

                                <p className="
                                  text-[10px]
                                  font-medium
                                  uppercase
                                  tracking-wide
                                  text-muted-foreground
                                ">
                                  {typeVente ===
                                  'detail'
                                    ? 'Prix détail'
                                    : 'Prix gros'}
                                </p>

                                <p className="
                                  mt-0.5
                                  text-lg
                                  font-black
                                  leading-none
                                  tabular-nums
                                  text-primary
                                ">
                                  {formaterPrix(
                                    prix
                                  )}{' '}
                                  <span className="
                                    text-xs
                                    font-bold
                                  ">
                                    F
                                  </span>
                                </p>

                              </div>

                              {magasinId && (
                                <div className="
                                  shrink-0
                                  text-right
                                ">

                                  <p className="
                                    text-[10px]
                                    text-muted-foreground
                                  ">
                                    Stock
                                  </p>

                                  {enRupture ? (

                                    <span className="
                                      mt-0.5
                                      inline-flex
                                      rounded-full
                                      bg-destructive/10
                                      px-2
                                      py-1
                                      text-[10px]
                                      font-bold
                                      text-destructive
                                    ">
                                      Rupture
                                    </span>

                                  ) : (

                                    <p className="
                                      text-xs
                                      font-bold
                                    ">
                                      {stockAffiche.toLocaleString(
                                        'fr-FR'
                                      )}{' '}
                                      <span className="
                                        font-normal
                                        text-muted-foreground
                                      ">
                                        {uniteAffichee ||
                                          ''}
                                      </span>
                                    </p>

                                  )}

                                </div>
                              )}

                            </div>

                          </div>

                        </button>
                      );
                    }
                  )}

                </div>

              )}

            </div>
          </>
        )}

      </div>

      {/* =====================================================
          PANIER
      ===================================================== */}

      <div className="
        flex
        w-full
        min-w-0
        max-h-[75vh]
        min-h-[420px]
        flex-col
        overflow-hidden
        rounded-3xl
        border
        bg-card
        shadow-xl
        lg:w-[410px]
        lg:shrink-0
        lg:h-[calc(100vh-8rem)]
        lg:max-h-none
        lg:min-h-0
      ">

        {/* HEADER PANIER */}

        <div className="
          shrink-0
          border-b
          bg-primary/[0.04]
          p-4
          sm:p-5
        ">

          <div className="
            flex
            items-center
            gap-3
          ">

            <div className="
              flex
              h-11
              w-11
              shrink-0
              items-center
              justify-center
              rounded-xl
              bg-primary
              text-primary-foreground
              shadow-sm
            ">
              <ShoppingCart className="h-5 w-5" />
            </div>

            <div className="min-w-0">

              <h3 className="
                truncate
                text-lg
                font-black
                text-primary
              ">
                {venteEnEdition
                  ? `Modification ${venteEnEdition.numero}`
                  : 'Panier client'}
              </h3>

              <p className="
                text-xs
                text-muted-foreground
              ">
                {panier.length}{' '}
                article
                {panier.length >
                1
                  ? 's'
                  : ''}
              </p>

            </div>

            {panier.length >
              0 && (
              <span className="
                ml-auto
                flex
                h-8
                min-w-8
                items-center
                justify-center
                rounded-full
                bg-primary
                px-2
                text-xs
                font-bold
                text-primary-foreground
              ">
                {
                  panier.length
                }
              </span>
            )}

          </div>

          {/* CLIENT */}

          {!venteEnEdition && (
            <div className="
              mt-4
              rounded-2xl
              border
              bg-background/80
              p-3
            ">

              <button
              type="button"
              onClick={() =>
                setClientInfoOuvert((prev) => !prev)
              }
              aria-expanded={clientInfoOuvert}
              className="
                flex
                w-full
                items-center
                justify-between
                gap-2
                text-left
                touch-manipulation
              "
            >
              <span className="flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />

                <span className="
                  text-xs
                  font-bold
                  uppercase
                  tracking-wide
                  text-muted-foreground
                ">
                  Informations client
                </span>
              </span>

              <span className="text-xs text-primary">
                {clientInfoOuvert ? 'Masquer' : 'Afficher'}
              </span>
            </button>
               {/* CHAMPS CLIENT : VISIBLES UNIQUEMENT SI OUVERTS */}

        {clientInfoOuvert && (
            <>
              <div className="
                grid
                grid-cols-1
                gap-2
                sm:grid-cols-2
              ">

                <div className="relative">

                  <User className="
                    pointer-events-none
                    absolute
                    left-3
                    top-1/2
                    h-4
                    w-4
                    -translate-y-1/2
                    text-muted-foreground
                  " />

                  <Input
                    placeholder="Prénom"
                    className="h-10 pl-9"
                    value={
                      clientInfo.prenom
                    }
                    onChange={(e) =>
                      setClientInfo(
                        {
                          ...clientInfo,
                          prenom:
                            e.target
                              .value,
                        }
                      )
                    }
                  />

                </div>

                <div>

                  <Input
                    placeholder="Nom"
                    className="h-10"
                    value={
                      clientInfo.nom
                    }
                    onChange={(e) =>
                      setClientInfo(
                        {
                          ...clientInfo,
                          nom:
                            e.target
                              .value,
                        }
                      )
                    }
                  />

                </div>

                <div className="
                  relative
                  sm:col-span-2
                ">

                  <Phone className="
                    pointer-events-none
                    absolute
                    left-3
                    top-1/2
                    h-4
                    w-4
                    -translate-y-1/2
                    text-muted-foreground
                  " />

                  <Input
                    type="tel"
                    inputMode="numeric"
                    placeholder="Téléphone : 01XXXXXXXX"
                    maxLength={10}
                    value={
                      clientInfo.telephone
                    }
                    onChange={(
                      e
                    ) => {
                      const value =
                        e.target.value
                          .replace(
                            /\D/g,
                            ''
                          )
                          .slice(
                            0,
                            10
                          );

                      setClientInfo(
                        {
                          ...clientInfo,
                          telephone:
                            value,
                        }
                      );

                      if (!value) {
                        setTelError(
                          ''
                        );
                      } else if (
                        !validatePhone(
                          value
                        )
                      ) {
                        setTelError(
                          '10 chiffres exactement, en commençant par 01.'
                        );
                      } else {
                        setTelError(
                          ''
                        );
                      }
                    }}
                    className="
                      h-10
                      pl-9
                    "
                  />

                </div>

              </div>

              {telError && (
                <p className="
                  mt-2
                  text-xs
                  font-medium
                  text-destructive
                ">
                  {telError}
                </p>
              )}
               </>
              )}
            </div>
          )}


        </div>

        {/* LIGNES PANIER */}

        <div className="
        min-h-0
        flex-1
        overflow-x-hidden
        overflow-y-auto
        overscroll-y-contain
        p-3
        sm:p-4
        touch-pan-y
        [-webkit-overflow-scrolling:touch]
      ">

          {panier.length ===
          0 ? (

            <div className="
              flex
              h-full
              min-h-[280px]
              flex-col
              items-center
              justify-center
              text-center
              text-muted-foreground
            ">

              <div className="
                mb-4
                flex
                h-16
                w-16
                items-center
                justify-center
                rounded-2xl
                bg-muted
              ">
                <ShoppingCart className="
                  h-8
                  w-8
                  opacity-30
                " />
              </div>

              <p className="
                font-semibold
              ">
                Panier vide
              </p>

              <p className="
                mt-1
                max-w-xs
                text-sm
              ">
                Touchez un produit
                pour l'ajouter à
                la vente.
              </p>

            </div>

          ) : (

            <div className="space-y-3">

              {panier.map((item, index) => {
              const itemKey = `${item.produitId}-${item.type}`;
              const estOuvert = articlesOuverts.has(itemKey);

              const basculerArticle = () => {
                setArticlesOuverts((prev) => {
                  const next = new Set(prev);

                  if (next.has(itemKey)) {
                    next.delete(itemKey);
                  } else {
                    next.add(itemKey);
                  }

                  return next;
                });
              };

              return (
                <div
                  key={itemKey}
                  className="
                    group
                    rounded-2xl
                    border
                    bg-background
                    p-3
                    shadow-sm
                    transition-all
                    duration-300
                    hover:shadow-md
                  "
                  style={{
                    animation: `fadeInUp .3s ease-out ${index * 35}ms both`,
                  }}
                >
                  {/* EN-TÊTE CLIQUABLE */}

                  <div className="flex items-center gap-2">

                    <button
                      type="button"
                      onClick={basculerArticle}
                      aria-expanded={estOuvert}
                      className="
                        flex
                        min-w-0
                        flex-1
                        items-center
                        justify-between
                        gap-2
                        text-left
                        touch-manipulation
                      "
                    >
                      <div className="min-w-0">

                        <p className="
                          break-words
                          text-sm
                          font-bold
                        ">
                          {item.nom}
                        </p>

                        <div className="
                          mt-1.5
                          flex
                          flex-wrap
                          items-center
                          gap-1.5
                        ">
                          <Badge
                            variant={
                              item.type === 'gros'
                                ? 'secondary'
                                : 'outline'
                            }
                            className="text-[10px]"
                          >
                            {item.type === 'gros' ? 'Gros' : 'Détail'}
                          </Badge>

                          {item.categorie && (
                            <span className="
                              rounded-full
                              bg-muted
                              px-2
                              py-0.5
                              text-[10px]
                              font-medium
                              text-muted-foreground
                            ">
                              {item.categorie}
                            </span>
                          )}
                           {/* EQUIVALENCE */}

                      {(item.equivalence ||
                        item.uniteDetail ||
                        item.uniteGros) && (
                        <span className="
                          mt-3
                          rounded-xl
                          bg-muted/50
                          px-3
                          py-2
                        ">
                          <p className="
                            mt-0.5
                            text-xs
                            font-semibold
                          ">
                            {formaterEquivalence(item)}
                          </p>
                        </span>
                      )}

                        </div>

                      </div>

                      <span className="
                        shrink-0
                        text-xs
                        font-medium
                        text-primary
                      ">
                        {estOuvert ? 'Masquer' : 'Plus'}
                      </span>

                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        retirerDuPanier(item.produitId, item.type)
                      }
                      className="
                        shrink-0
                        rounded-lg
                        p-2
                        text-destructive
                        transition-all
                        hover:bg-destructive/10
                        active:scale-90
                        touch-manipulation
                      "
                      aria-label={`Retirer ${item.nom}`}
                    >
                      <X className="h-4 w-4" />
                    </button>

                  </div>

                  {/* DÉTAILS ET CONTRÔLES */}

                 <div className={`
                      ${estOuvert ? 'block' : 'hidden'}
                      lg:!block
                      animate-[fadeInUp_.2s_ease-out]
                    `}>

                      {/* CONTRÔLES QUANTITÉ ET PRIX */}

                      <div className="
                        mt-3
                        flex
                        flex-col
                        gap-3
                        sm:flex-row
                        sm:items-center
                        sm:justify-between
                      ">

                        <div className="
                          flex
                          w-fit
                          items-center
                          gap-1
                          rounded-xl
                          bg-muted
                          p-1
                        ">

                          <button
                            type="button"
                            onClick={() =>
                              incrementerQuantite(
                                item.produitId,
                                item.type,
                                -1
                              )
                            }
                            className="
                              flex
                              h-9
                              w-9
                              items-center
                              justify-center
                              rounded-lg
                              bg-card
                              shadow-sm
                              transition-all
                              hover:bg-accent
                              active:scale-90
                              touch-manipulation
                            "
                            aria-label="Diminuer la quantité"
                          >
                            <Minus className="h-4 w-4" />
                          </button>

                          <Input
                            type="text"
                            inputMode="decimal"
                            value={item.quantite}
                            onChange={(e) =>
                              definirQuantiteManuelle(
                                item.produitId,
                                item.type,
                                e.target.value
                              )
                            }
                            className="
                              h-9
                              w-16
                              border-0
                              bg-card
                              px-1
                              text-center
                              font-bold
                              tabular-nums
                            "
                          />

                          <button
                            type="button"
                            onClick={() =>
                              incrementerQuantite(
                                item.produitId,
                                item.type,
                                1
                              )
                            }
                            className="
                              flex
                              h-9
                              w-9
                              items-center
                              justify-center
                              rounded-lg
                              bg-card
                              shadow-sm
                              transition-all
                              hover:bg-accent
                              active:scale-90
                              touch-manipulation
                            "
                            aria-label="Augmenter la quantité"
                          >
                            <Plus className="h-4 w-4" />
                          </button>

                          <span className="
                            px-1
                            text-xs
                            font-medium
                            text-muted-foreground
                          ">
                            {item.unite || 'unité'}
                          </span>

                        </div>

                        {canEditPrice ? (

                          <div className="
                            flex
                            w-full
                            items-center
                            gap-1
                            sm:w-auto
                          ">
                            <Input
                              type="text"
                              inputMode="decimal"
                              value={item.prixUnitaire}
                              onChange={(e) =>
                                definirPrixManuel(
                                  item.produitId,
                                  item.type,
                                  e.target.value
                                )
                              }
                              className="
                                h-9
                                w-full
                                text-right
                                text-sm
                                font-bold
                                tabular-nums
                                sm:w-28
                              "
                            />

                            <span className="text-xs font-bold">
                              F
                            </span>
                          </div>

                        ) : (

                          <div className="text-right">
                            <p className="
                              text-[10px]
                              text-muted-foreground
                            ">
                              Prix unitaire
                            </p>

                            <p className="
                              text-base
                              font-black
                              tabular-nums
                              text-primary
                            ">
                              {formaterPrix(item.prixUnitaire)} F
                            </p>
                          </div>

                        )}

                      </div>

                    </div>

                </div>
              );
            })}

            </div>
          )}

        </div>

        {/* TOTAL */}

        <div className="
          shrink-0
          border-t
          bg-card
          p-4
          sm:p-5
        ">

          {lastVente && (
            <div className="
              mb-4
              flex
              flex-col
              gap-3
              rounded-2xl
              border
              border-success/30
              bg-success/10
              p-3
              sm:flex-row
              sm:items-center
              sm:justify-between
            ">

              <div className="
                flex
                items-center
                gap-2
                text-success
              ">
                <CheckCircle className="
                  h-5
                  w-5
                  shrink-0
                " />

                <span className="
                  text-sm
                  font-semibold
                ">
                  Vente {lastVente.numero}
                </span>
              </div>

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={
                  handleImprimerTicket
                }
                className="
                  w-full
                  gap-2
                  border-success
                  text-success
                  hover:bg-success/10
                  sm:w-auto
                "
              >
                <Printer className="h-4 w-4" />
                Imprimer
              </Button>

            </div>
          )}

          <div className="
            mb-4
            flex
            items-end
            justify-between
            gap-4
          ">

            <div>
              <p className="
                text-xs
                font-semibold
                uppercase
                tracking-wide
                text-muted-foreground
              ">
                Total à payer
              </p>

              <p className="
                mt-1
                text-xs
                text-muted-foreground
              ">
                {panier.length}{' '}
                référence
                {panier.length >
                1
                  ? 's'
                  : ''}
              </p>
            </div>

            <p className="
              text-2xl
              font-black
              tabular-nums
              text-primary
              sm:text-3xl
            ">
              {formaterPrix(
                totalPanier
              )}{' '}
              <span className="
                text-lg
                font-bold
              ">
                F
              </span>
            </p>

          </div>

          <Button
            type="button"
            className="
              w-full
              min-h-14
              rounded-xl
              text-base
              font-black
              shadow-lg
              transition-all
              hover:scale-[1.01]
              hover:shadow-xl
              active:scale-[0.98]
              touch-manipulation
            "
            onClick={
              handleEncaisser
            }
            disabled={
              isProcessing ||
              panier.length ===
                0 ||
              Boolean(
                telError
              )
            }
          >
            {isProcessing ? (
              <>
                <Loader2 className="
                  mr-2
                  h-5
                  w-5
                  animate-spin
                " />
                Enregistrement...
              </>
            ) : (
              <>
                {venteEnEdition
                  ? `Enregistrer (${venteEnEdition.numero})`
                  : 'Enregistrer la commande'}

                <ArrowRight className="
                  ml-2
                  h-5
                  w-5
                " />
              </>
            )}
          </Button>

        </div>

      </div>

      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(10px);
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
          }
        }
      `}</style>

    </div>
  );
}