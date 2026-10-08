import {
  useMemo,
  useState,
} from 'react';

import { useProduits } from '@/features/produits/hooks/useProduits';
import { useMagasins } from '@/features/magasins/hooks/useMagasins';
import { useAchats } from '../hooks/useAchats';

import {
  AlertCircle,
  CheckCircle,
  Loader2,
  Minus,
  Plus,
  Search,
  ShoppingCart,
  Store,
  History,
  X,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
} from '@/components/ui/card';

const normaliserRecherche = (
  value
) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(
      /[\u0300-\u036f]/g,
      ''
    )
    .toLowerCase()
    .trim();

function formaterPrix(value) {
  const prix = Number(value);

  if (!Number.isFinite(prix)) {
    return '0';
  }

  return prix.toLocaleString(
    'fr-FR'
  );
}

export default function AchatsCreationPage({
  onVoirHistorique,
}) {
  const { magasins } =
    useMagasins();

  const magasinCentral =
    useMemo(
      () =>
        magasins.find(
          (m) =>
            m.type ===
            'entrepot_central'
        ),
      [magasins]
    );

  const {
    produits,
    loading,
  } = useProduits(
    magasinCentral?.id
  );

  const {
    createAchat,
    isProcessing,
  } = useAchats();

  const [
    fournisseur,
    setFournisseur,
  ] = useState('');

  const [
    searchTerm,
    setSearchTerm,
  ] = useState('');

  const [
    panier,
    setPanier,
  ] = useState([]);

  const [
    success,
    setSuccess,
  ] = useState(null);

  const [
    error,
    setError,
  ] = useState(null);

  /*
   * ---------------------------------------------------------
   * RECHERCHE NOM + CATÉGORIE
   * ---------------------------------------------------------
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
              produit.nom
            );

          const categorie =
            normaliserRecherche(
              produit.categorie
            );

          return (
            nom.includes(
              recherche
            ) ||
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
   * ---------------------------------------------------------
   * TOTAL
   * ---------------------------------------------------------
   */
  const totalAchat =
    useMemo(
      () =>
        panier.reduce(
          (
            total,
            item
          ) =>
            total +
            (parseFloat(
              item.quantite
            ) || 0) *
              (parseFloat(
                item.prixUnitaire
              ) || 0),
          0
        ),
      [panier]
    );

  /*
   * ---------------------------------------------------------
   * AJOUT
   * ---------------------------------------------------------
   */
  const ajouterAuPanier = (
    produit
  ) => {
    setError(null);

    setPanier(
      (prev) => {
        const existing =
          prev.find(
            (item) =>
              item.produitId ===
              produit.id
          );

        if (existing) {
          return prev.map(
            (item) =>
              item.produitId ===
              produit.id
                ? {
                    ...item,
                    quantite:
                      String(
                        (parseFloat(
                          item.quantite
                        ) || 0) + 1
                      ),
                  }
                : item
          );
        }

        return [
          ...prev,
          {
            produitId:
              produit.id,

            nom:
              produit.nom,

            categorie:
              produit.categorie,

            quantite: '1',

            prixUnitaire:
              produit.prixAchat ??
              '0',

            unite:
              produit.uniteGros ||
              produit.unite ||
              '',
          },
        ];
      }
    );
  };

  /*
   * ---------------------------------------------------------
   * QUANTITÉ
   * ---------------------------------------------------------
   */
  const incrementerQuantite = (
    produitId,
    delta
  ) => {
    setPanier(
      (prev) =>
        prev.map(
          (item) => {
            if (
              item.produitId !==
              produitId
            ) {
              return item;
            }

            let nouvelle =
              (parseFloat(
                item.quantite
              ) || 0) +
              delta;

            if (
              nouvelle < 0.01
            ) {
              nouvelle = 0.01;
            }

            return {
              ...item,
              quantite:
                String(
                  nouvelle
                ),
            };
          }
        )
    );
  };

  const definirQuantite = (
    produitId,
    value
  ) => {
    const propre =
      value
        .replace(',', '.')
        .replace(
          /[^0-9.]/g,
          ''
        );

    setPanier(
      (prev) =>
        prev.map(
          (item) =>
            item.produitId ===
            produitId
              ? {
                  ...item,
                  quantite:
                    propre,
                }
              : item
        )
    );
  };

  const definirPrix = (
    produitId,
    value
  ) => {
    const propre =
      value
        .replace(',', '.')
        .replace(
          /[^0-9.]/g,
          ''
        );

    setPanier(
      (prev) =>
        prev.map(
          (item) =>
            item.produitId ===
            produitId
              ? {
                  ...item,
                  prixUnitaire:
                    propre,
                }
              : item
        )
    );
  };

  const retirerDuPanier =
    (produitId) => {
      setPanier(
        (prev) =>
          prev.filter(
            (item) =>
              item.produitId !==
              produitId
          )
      );
    };

  /*
   * ---------------------------------------------------------
   * ENREGISTRER
   * ---------------------------------------------------------
   */
  const handleEnregistrer =
    async () => {
      setError(null);
      setSuccess(null);

      if (
        !fournisseur.trim()
      ) {
        setError(
          'Renseigne le nom du fournisseur.'
        );
        return;
      }

      if (!magasinCentral) {
        setError(
          "Aucun magasin central configuré."
        );
        return;
      }

      if (
        panier.length === 0
      ) {
        setError(
          "L'achat doit contenir au moins un produit."
        );
        return;
      }

      for (
        const item of panier
      ) {
        const qte =
          parseFloat(
            item.quantite
          );

        const prix =
          parseFloat(
            item.prixUnitaire
          );

        if (
          Number.isNaN(qte) ||
          qte <= 0
        ) {
          setError(
            `Quantité invalide pour "${item.nom}".`
          );
          return;
        }

        if (
          Number.isNaN(prix) ||
          prix < 0
        ) {
          setError(
            `Prix invalide pour "${item.nom}".`
          );
          return;
        }
      }

      try {
        const response =
          await createAchat({
            fournisseur:
              fournisseur.trim(),

            lignes:
              panier.map(
                (
                  item
                ) => ({
                  produitId:
                    item.produitId,

                  quantite:
                    String(
                      parseFloat(
                        item.quantite
                      )
                    ),

                  prixUnitaire:
                    String(
                      parseFloat(
                        item.prixUnitaire
                      )
                    ),
                })
              ),
          });

        setSuccess(
          `Achat enregistré — total : ${formaterPrix(
            response.montantTotal
          )} F`
        );

        setPanier([]);
        setFournisseur('');

        setTimeout(
          () =>
            setSuccess(null),
          5000
        );
      } catch (
        err
      ) {
        setError(
          err?.message ||
            "Erreur lors de l'enregistrement de l'achat."
        );
      }
    };

  return (
    <div className="w-full min-h-[calc(100vh-8rem)] pb-8">

      {/* =================================================
          EN-TÊTE
      ================================================= */}

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

        <div>
          <div className="flex items-center gap-3">

            <div className="
              flex
              h-12
              w-12
              shrink-0
              items-center
              justify-center
              rounded-2xl
              bg-primary/10
              text-primary
            ">
              <ShoppingCart className="h-6 w-6" />
            </div>

            <div>
              <h1 className="text-2xl font-black tracking-tight">
                Réception d'achat
              </h1>

              <p className="mt-1 text-sm text-muted-foreground">
                Enregistrez les produits reçus
                auprès de vos fournisseurs.
              </p>
            </div>

          </div>
        </div>

        {onVoirHistorique && (
          <Button
            type="button"
            variant="outline"
            onClick={
              onVoirHistorique
            }
            className="
              w-full
              sm:w-auto
              gap-2
              touch-manipulation
              transition-all
              hover:-translate-y-0.5
              hover:shadow-md
              active:scale-[0.98]
            "
          >
            <History className="h-4 w-4" />
            Voir l'historique
          </Button>
        )}

      </div>

      {/* =================================================
          DESTINATION
      ================================================= */}

      <Card className="
        mb-6
        overflow-hidden
        border-primary/10
        shadow-sm
        transition-all
        duration-300
        hover:shadow-md
      ">

        <CardContent className="p-4 sm:p-5">

          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

            <div className="flex items-center gap-3">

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
                <Store className="h-5 w-5" />
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Destination
                </p>

                <p className="font-bold">
                  {magasinCentral?.nom ||
                    'Chargement...'}
                </p>
              </div>

            </div>

            <div className="w-full md:max-w-sm">

              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Fournisseur
              </label>

              <Input
                value={
                  fournisseur
                }
                onChange={(e) =>
                  setFournisseur(
                    e.target.value
                  )
                }
                placeholder="Ex. Pêcheur S.A."
                className="mt-1.5 h-11 bg-background"
              />

            </div>

          </div>

        </CardContent>
      </Card>

      {/* =================================================
          ERREUR / SUCCÈS
      ================================================= */}

      {error && (
        <Card className="
          mb-6
          border-destructive/30
          bg-destructive/10
          animate-[fadeInUp_0.25s_ease-out]
        ">
          <CardContent className="flex items-center gap-2 p-4 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </CardContent>
        </Card>
      )}

      {success && (
        <Card className="
          mb-6
          border-success/30
          bg-success/10
          animate-[fadeInUp_0.3s_ease-out]
        ">
          <CardContent className="flex items-center gap-2 p-4 text-sm font-medium text-success">
            <CheckCircle className="h-5 w-5 shrink-0" />
            {success}
          </CardContent>
        </Card>
      )}

      {/* =================================================
          CATALOGUE + PANIER
      ================================================= */}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_460px]">

        {/* CATALOGUE */}

        <Card className="overflow-hidden shadow-sm">

          <CardContent className="p-4 sm:p-6">

            <div className="mb-5">

              <h2 className="text-lg font-bold">
                Produits disponibles
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                Recherchez un produit par son
                <strong> nom </strong>
                ou sa
                <strong> catégorie</strong>.
              </p>

            </div>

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

            <div className="mt-5">

              {loading ? (
                <div className="flex min-h-[320px] items-center justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : filteredProduits.length === 0 ? (

                <div className="
                  flex
                  min-h-[320px]
                  flex-col
                  items-center
                  justify-center
                  text-center
                  text-muted-foreground
                ">

                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
                    <Search className="h-8 w-8 opacity-40" />
                  </div>

                  <p className="font-semibold">
                    Aucun produit trouvé
                  </p>

                  <p className="mt-1 max-w-sm text-sm">
                    Essayez un autre nom de produit
                    ou une autre catégorie.
                  </p>

                </div>

              ) : (

                <div className="
                  grid
                  grid-cols-2
                  gap-3
                  sm:grid-cols-3
                  lg:grid-cols-3
                  2xl:grid-cols-4
                ">

                  {filteredProduits.map(
                    (
                      produit,
                      index
                    ) => (

                      <button
                        type="button"
                        key={
                          produit.id
                        }
                        onClick={() =>
                          ajouterAuPanier(
                            produit
                          )
                        }
                        className="
                          group
                          relative
                          min-h-[155px]
                          touch-manipulation
                          select-none
                          overflow-hidden
                          rounded-2xl
                          border
                          border-border
                          bg-background
                          p-4
                          text-left
                          shadow-sm
                          transition-all
                          duration-300
                          hover:-translate-y-1
                          hover:border-primary/40
                          hover:shadow-xl
                          active:scale-[0.96]
                          focus-visible:outline-none
                          focus-visible:ring-2
                          focus-visible:ring-primary
                        "
                        style={{
                          animation:
                            `fadeInUp .4s ease-out ${index * 35}ms both`,
                        }}
                      >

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

                        <div className="flex min-h-[115px] flex-col justify-between">

                          <div>

                            <h3 className="
                              font-bold
                              leading-tight
                              break-words
                            ">
                              {
                                produit.nom
                              }
                            </h3>

                            <span className="
                              mt-2
                              inline-flex
                              max-w-full
                              rounded-full
                              bg-primary/10
                              px-2.5
                              py-1
                              text-[11px]
                              font-semibold
                              text-primary
                            ">
                              {
                                produit.categorie ||
                                'Sans catégorie'
                              }
                            </span>

                          </div>

                          <div className="mt-4">

                            <p className="text-lg font-black tabular-nums text-primary">
                              {formaterPrix(
                                produit.prixAchat
                              )}{' '}
                              F
                            </p>

                            <p className="mt-1 text-xs text-muted-foreground">
                              par{' '}
                              {produit.uniteGros ||
                                produit.unite ||
                                'unité'}
                            </p>

                          </div>

                        </div>

                        <div className="
                          absolute
                          bottom-3
                          right-3
                          flex
                          h-9
                          w-9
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
                        </div>

                      </button>

                    )
                  )}

                </div>

              )}

            </div>

          </CardContent>
        </Card>

        {/* PANIER */}

        <Card className="
          flex
          min-h-[560px]
          flex-col
          overflow-hidden
          rounded-3xl
          border-primary/10
          shadow-xl
          xl:sticky
          xl:top-4
          xl:h-[calc(100vh-7rem)]
          xl:min-h-0
        ">

          <div className="
            shrink-0
            border-b
            bg-primary/[0.04]
            p-4
            sm:p-5
          ">

            <div className="flex items-center gap-3">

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
              ">
                <ShoppingCart className="h-5 w-5" />
              </div>

              <div className="min-w-0">

                <h2 className="font-bold text-lg">
                  Marchandise reçue
                </h2>

                <p className="text-xs text-muted-foreground">
                  {panier.length === 0
                    ? 'Votre liste est vide'
                    : `${panier.length} référence${panier.length > 1 ? 's' : ''} sélectionnée${panier.length > 1 ? 's' : ''}`}
                </p>

              </div>

              {panier.length > 0 && (
                <span className="
                  ml-auto
                  flex
                  h-8
                  min-w-8
                  items-center
                  justify-center
                  rounded-full
                  bg-primary
                  px-2.5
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

          </div>

          <div className="
            min-h-[240px]
            flex-1
            overflow-y-auto
            overscroll-contain
            p-3
            sm:p-4
          ">

            {panier.length === 0 ? (

              <div className="
                flex
                h-full
                min-h-[260px]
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
                  <ShoppingCart className="h-8 w-8 opacity-30" />
                </div>

                <p className="font-semibold">
                  Aucune marchandise
                </p>

                <p className="mt-1 max-w-xs text-sm">
                  Cliquez sur une carte produit
                  pour l'ajouter à la réception.
                </p>

              </div>

            ) : (

              <div className="space-y-3">

                {panier.map(
                  (
                    item,
                    index
                  ) => (

                    <div
                      key={
                        item.produitId
                      }
                      className="
                        group
                        rounded-2xl
                        border
                        bg-background
                        p-3
                        shadow-sm
                        animate-[fadeInUp_.3s_ease-out_both]
                        transition-all
                        duration-300
                        hover:shadow-md
                      "
                      style={{
                        animationDelay:
                          `${index * 40}ms`,
                      }}
                    >

                      <div className="
                        flex
                        items-start
                        justify-between
                        gap-3
                      ">

                        <div className="min-w-0">

                          <p className="
                            font-semibold
                            text-sm
                            break-words
                          ">
                            {
                              item.nom
                            }
                          </p>

                          <span className="
                            mt-1
                            inline-flex
                            rounded-full
                            bg-muted
                            px-2
                            py-1
                            text-[10px]
                            font-medium
                            text-muted-foreground
                          ">
                            {
                              item.categorie
                            }
                          </span>

                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            retirerDuPanier(
                              item.produitId
                            )
                          }
                          className="
                            shrink-0
                            rounded-lg
                            p-2
                            text-destructive
                            transition-colors
                            hover:bg-destructive/10
                            active:scale-90
                            touch-manipulation
                          "
                          aria-label={`Retirer ${item.nom}`}
                        >
                          <X className="h-4 w-4" />
                        </button>

                      </div>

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
                                -1
                              )
                            }
                            className="
                              rounded-lg
                              p-2
                              transition-all
                              hover:bg-card
                              active:scale-90
                              touch-manipulation
                            "
                          >
                            <Minus className="h-4 w-4" />
                          </button>

                          <Input
                            type="text"
                            inputMode="decimal"
                            value={
                              item.quantite
                            }
                            onChange={(
                              e
                            ) =>
                              definirQuantite(
                                item.produitId,
                                e.target
                                  .value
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
                                1
                              )
                            }
                            className="
                              rounded-lg
                              p-2
                              transition-all
                              hover:bg-card
                              active:scale-90
                              touch-manipulation
                            "
                          >
                            <Plus className="h-4 w-4" />
                          </button>

                          <span className="
                            px-1
                            text-xs
                            text-muted-foreground
                          ">
                            {
                              item.unite
                            }
                          </span>

                        </div>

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
                            value={
                              item.prixUnitaire
                            }
                            onChange={(
                              e
                            ) =>
                              definirPrix(
                                item.produitId,
                                e.target
                                  .value
                              )
                            }
                            className="
                              h-9
                              w-full
                              text-right
                              font-bold
                              tabular-nums
                              sm:w-28
                            "
                          />

                          <span className="text-xs font-bold">
                            F
                          </span>

                        </div>

                      </div>

                    </div>

                  )
                )}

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

            <div className="
              mb-4
              flex
              items-end
              justify-between
              gap-4
            ">

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Coût total
                </p>

                <p className="mt-1 text-sm text-muted-foreground">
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
                  totalAchat
                )}{' '}
                F
              </p>

            </div>

            <Button
              type="button"
              onClick={
                handleEnregistrer
              }
              disabled={
                isProcessing ||
                panier.length ===
                  0
              }
              className="
                w-full
                min-h-12
                rounded-xl
                text-base
                font-bold
                shadow-lg
                transition-all
                hover:scale-[1.01]
                hover:shadow-xl
                active:scale-[0.98]
                touch-manipulation
              "
            >

              {isProcessing && (
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              )}

              Enregistrer l'approvisionnement

            </Button>

          </div>

        </Card>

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