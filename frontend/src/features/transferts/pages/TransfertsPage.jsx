import {
  useEffect,
  useMemo,
  useState,
} from 'react';

import { useAuth } from '@/auth/useAuth';
import { ROLES } from '@/auth/roles';

import { useProduits } from '@/features/produits/hooks/useProduits';
import { useMagasins } from '@/features/magasins/hooks/useMagasins';
import { useTransferts } from '../hooks/useTransferts';

import { normaliserDecimal } from '@/utils/format';
import { TYPE_MAGASIN } from '@/constants/enums';


import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

import { Badge } from '@/components/ui/badge';

import {
  AlertCircle,
  ArrowRight,
  CheckCircle,
  Filter,
  Loader2,
  Minus,
  Plus,
  Search,
  Store,
  Truck,
  X,
} from 'lucide-react';

import { Pagination } from '@/components/shared/Pagination';

import { TransfertCard } from '../components/TransfertCard';
import { TransfertDetailModal } from '../components/TransfertDetailModal';

export default function TransfertsPage() {
  const { user } = useAuth();

  const isAdmin =
    user?.roles?.includes(
      ROLES.ADMIN
    );
  const estGerantMagasinCentral = user?.magasin?.type === TYPE_MAGASIN.ENTREPOT_CENTRAL;
  const peutChoisirSource = isAdmin || estGerantMagasinCentral;

  const { magasins } =
    useMagasins();

  const [sourceId, setSourceId] =
    useState(
      user?.magasinId ||
      user?.magasin?.id ||
      ''
    );

  const [destinationId, setDestinationId] =
    useState('');

  // useEffect qui forçait sourceId
useEffect(() => {
  if (!peutChoisirSource && user?.magasin?.id) {
    setSourceId(user.magasin.id);
  }
}, [user, peutChoisirSource]);

  const {
    produits,
    loading,
    refetch,
  } =
    useProduits(sourceId);

  const {
    createTransfert,
    confirmerTransfert,
    annulerTransfert,
    isProcessing,

    transferts: historique,
    total,
    page,
    setPage,
    limite,

    loading: loadingHistory,
    error: historyError,

    startDate,
    setStartDate,

    endDate,
    setEndDate,

    magasinId,
    setMagasinId,

    direction,
    setDirection,

    refetch: refetchHistory,
  } = useTransferts();

  const [searchTerm, setSearchTerm] =
    useState('');

  const [panier, setPanier] =
    useState([]);

  const [success, setSuccess] =
    useState(null);

  const [error, setError] =
    useState(null);

  const [
    historyActionError,
    setHistoryActionError,
  ] = useState(null);

  const [
    transfertOuvert,
    setTransfertOuvert,
  ] = useState(null);

  /*
   * =========================================================
   * RESET PANIER AU CHANGEMENT DE SOURCE
   * =========================================================
   */
  useEffect(() => {
    setPanier([]);
    setError(null);
    setSearchTerm('');
  }, [sourceId]);

  /*
   * =========================================================
   * DIRECTION
   * =========================================================
   */
  // useEffect qui reinitialise la direction
useEffect(() => {
  if (peutChoisirSource && !magasinId) {
    setDirection('');
  }
}, [peutChoisirSource, magasinId, setDirection]);

  const afficherFiltreDirection =
    !peutChoisirSource ||
    Boolean(magasinId);

  /*
   * =========================================================
   * RECHERCHE NOM + CATÉGORIE
   * =========================================================
   */
  const filteredProduits =
    useMemo(() => {
      const recherche =
        searchTerm
          .trim()
          .toLowerCase();

      if (!recherche) {
        return produits;
      }

      return produits.filter(
        (produit) => {
          const nom =
            produit.nom
              ?.toLowerCase() ||
            '';

          const categorie =
            produit.categorie
              ?.toLowerCase() ||
            '';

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
   * =========================================================
   * PANIER
   * =========================================================
   */
  const ajouterAuPanier = (
    produit
  ) => {
    setError(null);

    setPanier((prev) => {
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
        {
          produitId:
            produit.id,

          nom:
            produit.nom,

          categorie:
            produit.categorie,

          quantite:
            '1',

          unite:
            produit.uniteGros,

          stockDispo:
            produit.stockQuantite,

          equivalence:
            produit.equivalence,

          uniteDetail:
            produit.uniteDetail,

          uniteGros:
            produit.uniteGros,
        },
        ...prev,
      ];
    });
  };

  const incrementerQuantite =
    (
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

              let nouvelleQuantite =
                (parseFloat(
                  item.quantite
                ) || 0) + delta;

              if (
                nouvelleQuantite <
                0.01
              ) {
                nouvelleQuantite =
                  0.01;
              }

              return {
                ...item,
                quantite:
                  String(
                    nouvelleQuantite
                  ),
              };
            }
          )
      );
    };

  const definirQuantite =
    (
      produitId,
      value
    ) => {
      const cleanValue =
        normaliserDecimal(
          value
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
                      cleanValue,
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
   * =========================================================
   * CRÉATION
   * =========================================================
   */
  const handleEnregistrer =
    async () => {
      setError(null);
      setSuccess(null);

      if (
        !sourceId ||
        !destinationId
      ) {
        setError(
          'Veuillez sélectionner le magasin source et destination.'
        );
        return;
      }

      if (
        sourceId ===
        destinationId
      ) {
        setError(
          'Le magasin source et le magasin destination doivent être différents.'
        );
        return;
      }

      if (
        panier.length === 0
      ) {
        setError(
          'Le transfert doit contenir au moins un produit.'
        );
        return;
      }

      for (
        const item of panier
      ) {
        const quantite =
          parseFloat(
            item.quantite
          );

        const stock =
          parseFloat(
            item.stockDispo
          ) || 0;

        if (
          Number.isNaN(
            quantite
          ) ||
          quantite <= 0
        ) {
          setError(
            `Quantité invalide pour "${item.nom}".`
          );
          return;
        }

        if (
          quantite > stock
        ) {
          setError(
            `Stock insuffisant pour "${item.nom}". Disponible : ${stock} ${item.unite}.`
          );
          return;
        }
      }

      try {
        await createTransfert({
          magasinSourceId:
            sourceId,

          magasinDestinationId:
            destinationId,

          lignes:
            panier.map(
              (item) => ({
                produitId:
                  item.produitId,

                quantite:
                  String(
                    parseFloat(
                      item.quantite
                    )
                  ),
              })
            ),
        });

        setSuccess(
          'Transfert créé. Il est maintenant en attente de réception par le magasin destination.'
        );

        setPanier([]);

        await refetch();
        await refetchHistory();

        setTimeout(
          () => setSuccess(null),
          5000
        );
      } catch (err) {
        setError(
          err?.message ||
            'Erreur lors de la création du transfert.'
        );
      }
    };

  /*
   * =========================================================
   * ACTIONS HISTORIQUE
   * =========================================================
   */
  const handleConfirmer =
    async (id) => {
      setHistoryActionError(
        null
      );

      try {
        await confirmerTransfert(
          id
        );

        await refetchHistory();
      } catch (err) {
        setHistoryActionError(
          err?.message ||
            'Erreur lors de la confirmation.'
        );
      }
    };

  const handleAnnuler =
    async (id) => {
      setHistoryActionError(
        null
      );

      try {
        await annulerTransfert(
          id
        );

        await refetchHistory();
      } catch (err) {
        setHistoryActionError(
          err?.message ||
            "Erreur lors de l'annulation."
        );
      }
    };

  /*
   * =========================================================
   * FILTRES
   * =========================================================
   */
  const handleFilterSubmit =
    (event) => {
      event.preventDefault();

      /*
       * Les setters du hook déclenchent déjà
       * le chargement. Aucun refetch manuel
       * nécessaire ici.
       */
    };

  const reinitialiserFiltres =
    () => {
      setStartDate('');
      setEndDate('');
      setMagasinId('');
      setDirection('');
    };

  const magasinReferenceHistorique =
    magasinId ||
    user?.magasin?.id ||
    user?.magasinId ||
    null;

  const totalPages =
    Math.max(
      1,
      Math.ceil(
        total / limite
      )
    );

  return (
    <div className="space-y-6">

      {/* =====================================================
          CRÉATION
      ===================================================== */}

      <div className="
        grid
        min-h-[calc(100vh-8rem)]
        grid-cols-1
        gap-6
        lg:grid-cols-[minmax(0,1fr)_400px]
      ">

        {/* ===================================================
            CATALOGUE
        =================================================== */}

        <section className="
          flex
          min-w-0
          flex-col
          gap-4
        ">
          <div>
            <div className="
              flex items-center gap-2
            ">
              <Truck className="
                h-6 w-6 text-primary
              " />

              <h1 className="
                text-2xl
                font-bold
                tracking-tight
              ">
                Transfert de stock
              </h1>
            </div>

            <p className="
              mt-1
              text-sm
              text-muted-foreground
            ">
              Déplacez les marchandises
              entre vos différents magasins.
            </p>
          </div>

          {/* MAGASINS */}
          <Card className="
            border-primary/10
            shadow-sm
            transition-all
            hover:shadow-md
          ">
            <CardContent className="p-4">
              <div className="
                grid gap-4
                md:grid-cols-2
              ">
                <div className="space-y-2">
                  <label className="
                    flex items-center
                    gap-1.5
                    text-sm font-semibold
                  ">
                    <Store className="
                      h-4 w-4
                      text-primary
                    " />
                    Magasin source
                  </label>

                  <select
                    value={sourceId}
                    onChange={(
                      event
                    ) =>
                      setSourceId(
                        event.target.value
                      )
                    }
                    disabled={!peutChoisirSource}
                    className="
                      flex h-10 w-full
                      rounded-xl
                      border border-input
                      bg-card
                      px-3 py-2
                      text-sm
                      shadow-sm
                      outline-none
                      transition-all
                      focus:ring-2
                      focus:ring-primary/20
                      disabled:cursor-not-allowed
                      disabled:opacity-60
                    "
                  >
                    <option value="">
                      Sélectionner...
                    </option>

                    {magasins.map(
                      (magasin) => (
                        <option
                          key={
                            magasin.id
                          }
                          value={
                            magasin.id
                          }
                        >
                          {magasin.nom}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="
                    flex items-center
                    gap-1.5
                    text-sm font-semibold
                  ">
                    <Store className="
                      h-4 w-4
                      text-primary
                    " />
                    Magasin destination
                  </label>

                  <select
                    value={
                      destinationId
                    }
                    onChange={(
                      event
                    ) =>
                      setDestinationId(
                        event.target.value
                      )
                    }
                    className="
                      flex h-10 w-full
                      rounded-xl
                      border border-input
                      bg-card
                      px-3 py-2
                      text-sm
                      shadow-sm
                      outline-none
                      transition-all
                      focus:ring-2
                      focus:ring-primary/20
                    "
                  >
                    <option value="">
                      Sélectionner...
                    </option>

                    {magasins
                      .filter(
                        (magasin) =>
                          magasin.id !==
                          sourceId
                      )
                      .map(
                        (magasin) => (
                          <option
                            key={
                              magasin.id
                            }
                            value={
                              magasin.id
                            }
                          >
                            {magasin.nom}
                          </option>
                        )
                      )}
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* MESSAGE */}
          {error && (
            <Card className="
              border-destructive/30
              bg-destructive/5
              shadow-sm
            ">
              <CardContent className="
                flex items-start
                gap-3 p-4
                text-sm text-destructive
              ">
                <AlertCircle className="
                  mt-0.5
                  h-5 w-5
                  shrink-0
                " />

                <span>{error}</span>
              </CardContent>
            </Card>
          )}

          {/* RECHERCHE */}
          <Card className="
            shadow-sm
            transition-all
            hover:shadow-md
          ">
            <CardContent className="p-4">
              <div className="
                relative
              ">
                <Search className="
                  pointer-events-none
                  absolute left-3
                  top-1/2
                  h-5 w-5
                  -translate-y-1/2
                  text-muted-foreground
                " />

                <Input
                  placeholder="
                    Rechercher par nom
                    ou catégorie...
                  "
                  value={
                    searchTerm
                  }
                  onChange={(
                    event
                  ) =>
                    setSearchTerm(
                      event.target.value
                    )
                  }
                  disabled={!sourceId}
                  className="
                    h-12
                    rounded-xl
                    bg-background
                    pl-10
                    text-base
                  "
                />
              </div>
            </CardContent>
          </Card>

          {/* PRODUITS
              Cette zone a son propre scroll
              sur mobile, tablette ET desktop. */}
          <div className="
            min-h-0
            h-[48vh]
            sm:h-[52vh]
            md:h-[56vh]
            lg:h-auto
            lg:flex-1
            overflow-y-auto
            overscroll-contain
            pr-1
            pb-4
            touch-pan-y
            scrollbar-thin
          ">
            {loading ? (
              <div className="
                flex min-h-[300px]
                items-center
                justify-center
              ">
                <Loader2 className="
                  h-8 w-8
                  animate-spin
                  text-primary
                " />
              </div>
            ) : filteredProduits.length === 0 ? (
              <div className="
                flex min-h-[300px]
                flex-col
                items-center
                justify-center
                rounded-2xl
                border
                border-dashed
                text-center
              ">
                <Search className="
                  mb-4
                  h-10 w-10
                  text-muted-foreground/40
                " />

                <p className="font-semibold">
                  Aucun produit trouvé
                </p>

                <p className="
                  mt-1
                  text-sm
                  text-muted-foreground
                ">
                  Essayez une autre recherche.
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
                  (produit) => {
                    const stockDispo =
                      parseFloat(
                        produit.stockQuantite ||
                          0
                      );

                    const enRupture =
                      stockDispo <= 0;

                    return (
                      <button
                        type="button"
                        key={produit.id}
                        onClick={() =>
                          ajouterAuPanier(
                            produit
                          )
                        }
                        disabled={
                          enRupture
                        }
                        className={`
                          group
                          relative
                          flex
                          min-h-[150px]
                          flex-col
                          justify-between
                          overflow-hidden
                          rounded-2xl
                          border-2
                          p-4
                          text-left
                          shadow-sm
                          transition-all
                          duration-300
                          touch-manipulation
                          active:scale-[0.97]

                          ${
                            enRupture
                              ? `
                                cursor-not-allowed
                                border-muted
                                opacity-50
                              `
                              : `
                                border-border
                                bg-card
                                hover:-translate-y-1
                                hover:border-primary/40
                                hover:bg-accent/40
                                hover:shadow-xl
                              `
                          }
                        `}
                      >
                        {!enRupture && (
                          <div className="
                            absolute inset-x-0
                            top-0 h-1
                            bg-primary
                            opacity-0
                            transition-opacity
                            group-hover:opacity-100
                          " />
                        )}

                        <div className="min-w-0">
                          <p className="
                            font-bold
                            leading-tight
                          ">
                            {produit.nom}
                          </p>

                          <Badge
                            variant="outline"
                            className="
                              mt-2
                              text-[10px]
                            "
                          >
                            {produit.categorie}
                          </Badge>
                        </div>

                        <div className="
                          mt-4
                          rounded-xl
                          bg-muted/50
                          p-3
                        ">
                          <p className="
                            text-xs
                            text-muted-foreground
                          ">
                            Stock disponible
                          </p>

                          <p className={`
                            mt-1
                            text-sm
                            font-bold
                            ${
                              enRupture
                                ? 'text-destructive'
                                : 'text-primary'
                            }
                          `}>
                            {enRupture
                              ? 'Rupture'
                              : `${stockDispo.toLocaleString('fr-FR')} ${produit.uniteGros || ''}`}
                          </p>

                          <p className="
                            mt-2
                            text-[10px]
                            text-muted-foreground
                          ">
                            {produit.equivalence}{' '}
                            {produit.uniteDetail}/
                            {produit.uniteGros}
                          </p>
                        </div>
                      </button>
                    );
                  }
                )}
              </div>
            )}
          </div>
        </section>

        {/* ===================================================
            PANIER
        =================================================== */}

        <aside className="
          flex
          min-h-[520px]
          flex-col
          overflow-hidden
          rounded-2xl
          border
          bg-card
          shadow-xl
          lg:sticky
          lg:top-4
          lg:h-[calc(100vh-8rem)]
        ">
          <div className="
            shrink-0
            border-b
            bg-primary/5
            p-5
          ">
            <div className="
              flex
              items-center
              gap-3
            ">
              <div className="
                flex h-11 w-11
                items-center
                justify-center
                rounded-xl
                bg-primary/10
                text-primary
              ">
                <ArrowRight className="
                  h-6 w-6
                " />
              </div>

              <div>
                <h2 className="
                  font-bold text-lg
                ">
                  Marchandise à transférer
                </h2>

                <p className="
                  text-xs
                  text-muted-foreground
                ">
                  {panier.length} produit
                  {panier.length >
                  1
                    ? 's'
                    : ''}
                </p>
              </div>
            </div>
          </div>

          {/* PANIER SCROLLABLE
              quel que soit l'écran */}
          <div className="
            min-h-0
            flex-1
            overflow-y-auto
            overscroll-contain
            p-4
            space-y-3
            touch-pan-y
            scrollbar-thin
          ">
            {panier.length === 0 ? (
              <div className="
                flex h-full
                min-h-[220px]
                flex-col
                items-center
                justify-center
                text-center
                text-muted-foreground
              ">
                <ArrowRight className="
                  mb-4
                  h-12 w-12
                  opacity-20
                " />

                <p className="font-medium">
                  Liste vide
                </p>

                <p className="text-sm">
                  Cliquez sur un produit
                  pour l'ajouter.
                </p>
              </div>
            ) : (
              panier.map(
                (item) => (
                  <div
                    key={
                      item.produitId
                    }
                    className="
                      rounded-xl
                      border
                      bg-background
                      p-3
                      transition-all
                      duration-200
                      hover:border-primary/20
                      hover:shadow-sm
                    "
                  >
                    <div className="
                      flex
                      items-start
                      justify-between
                      gap-2
                    ">
                      <div className="min-w-0">
                        <p className="
                          truncate
                          font-semibold
                          text-sm
                        ">
                          {item.nom}
                        </p>

                        <p className="
                          mt-0.5
                          text-xs
                          text-muted-foreground
                        ">
                          {item.categorie}
                        </p>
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
                          active:bg-destructive/20
                        "
                        aria-label={`Retirer ${item.nom}`}
                      >
                        <X className="
                          h-4 w-4
                        " />
                      </button>
                    </div>

                    <div className="
                      mt-3
                      flex
                      flex-col
                      gap-3
                    ">
                      <div className="
                        flex
                        items-center
                        justify-between
                        gap-2
                      ">
                        <div className="
                          flex
                          items-center
                          gap-2
                          rounded-lg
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
                              rounded-md
                              p-2
                              shadow-sm
                              transition-all
                              hover:bg-card
                              active:scale-95
                            "
                          >
                            <Minus className="
                              h-4 w-4
                            " />
                          </button>

                          <Input
                            type="text"
                            inputMode="decimal"
                            value={
                              item.quantite
                            }
                            onChange={(
                              event
                            ) =>
                              definirQuantite(
                                item.produitId,
                                event.target.value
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
                              rounded-md
                              p-2
                              shadow-sm
                              transition-all
                              hover:bg-card
                              active:scale-95
                            "
                          >
                            <Plus className="
                              h-4 w-4
                            " />
                          </button>

                          <span className="
                            text-xs
                            text-muted-foreground
                          ">
                            {item.unite}
                          </span>
                        </div>

                        <span className="
                          text-xs
                          text-muted-foreground
                        ">
                          Dispo: {
                            parseFloat(
                              item.stockDispo
                            ) || 0
                          }
                        </span>
                      </div>

                      {/* ÉQUIVALENCE DU PRODUIT */}
                      <div className="
                        rounded-lg
                        bg-primary/5
                        px-3
                        py-2
                      ">
                        <p className="
                          text-[10px]
                          text-muted-foreground
                        ">
                          Équivalence
                        </p>

                        <p className="
                          mt-0.5
                          text-xs
                          font-semibold
                          text-primary
                        ">
                          {item.equivalence}{' '}
                          {item.uniteDetail}/
                          {item.uniteGros}
                        </p>
                      </div>
                    </div>
                  </div>
                )
              )
            )}
          </div>

          {/* FOOTER PANIER */}
          <div className="
            shrink-0
            border-t
            bg-card
            p-5
          ">
            {success && (
              <div className="
                mb-3
                flex items-center
                gap-2
                rounded-xl
                border
                border-success
                bg-success/10
                p-3
                font-medium
                text-success
              ">
                <CheckCircle className="
                  h-5 w-5
                  shrink-0
                " />

                <span className="text-sm">
                  {success}
                </span>
              </div>
            )}

            <Button
              type="button"
              className="
                h-14 w-full
                text-lg
                font-bold
                shadow-lg
                transition-all
                duration-200
                active:scale-[0.98]
              "
              onClick={
                handleEnregistrer
              }
              disabled={
                isProcessing ||
                panier.length === 0
              }
            >
              {isProcessing && (
                <Loader2 className="
                  mr-2
                  h-5 w-5
                  animate-spin
                " />
              )}

              Valider le transfert
            </Button>
          </div>
        </aside>
      </div>

      {/* =====================================================
          HISTORIQUE
      ===================================================== */}

      <Card className="
        overflow-visible
        shadow-sm
        transition-all
        hover:shadow-md
      ">
        <CardHeader>
          <div className="
            flex flex-col
            gap-2
            sm:flex-row
            sm:items-center
            sm:justify-between
          ">
            <CardTitle className="
              flex items-center
              gap-2
            ">
              Historique des transferts
            </CardTitle>

            <span className="
              text-xs
              text-muted-foreground
            ">
              {total} transfert
              {total > 1
                ? 's'
                : ''}
            </span>
          </div>
        </CardHeader>

        <CardContent>
          <form
            onSubmit={
              handleFilterSubmit
            }
            className="
              mb-6
              flex flex-col
              gap-4
              border-b
              pb-5
              sm:flex-row
              sm:flex-wrap
              sm:items-end
          ">
            {peutChoisirSource && (
              <div className="
                flex w-full
                flex-col gap-1
                sm:w-auto
              ">
                <label className="
                  text-xs
                  font-medium
                  text-muted-foreground
                ">
                  Magasin
                </label>

                <select
                  value={
                    magasinId
                  }
                  onChange={(
                    event
                  ) =>
                    setMagasinId(
                      event.target.value
                    )
                  }
                  className="
                    h-9
                    w-full
                    rounded-md
                    border
                    border-input
                    bg-card
                    px-3 py-1
                    text-sm
                    sm:w-auto
                  "
                >
                  <option value="">
                    Tous les magasins
                  </option>

                  {magasins.map(
                    (magasin) => (
                      <option
                        key={
                          magasin.id
                        }
                        value={
                          magasin.id
                        }
                      >
                        {magasin.nom}
                      </option>
                    )
                  )}
                </select>
              </div>
            )}

            {afficherFiltreDirection && (
              <div className="
                flex w-full
                flex-col gap-1
                sm:w-auto
              ">
                <label className="
                  text-xs
                  font-medium
                  text-muted-foreground
                ">
                  Sens
                </label>

                <select
                  value={
                    direction
                  }
                  onChange={(
                    event
                  ) =>
                    setDirection(
                      event.target.value
                    )
                  }
                  className="
                    h-9
                    w-full
                    rounded-md
                    border
                    border-input
                    bg-card
                    px-3 py-1
                    text-sm
                    sm:w-auto
                  "
                >
                  <option value="">
                    Tous
                  </option>

                  <option value="entrant">
                    Reçus (entrant)
                  </option>

                  <option value="sortant">
                    Envoyés (sortant)
                  </option>
                </select>
              </div>
            )}

            <div className="
              flex w-full
              flex-col gap-1
              sm:w-auto
            ">
              <label className="
                text-xs
                font-medium
                text-muted-foreground
              ">
                Date de début
              </label>

              <Input
                type="date"
                value={
                  startDate
                }
                onChange={(
                  event
                ) =>
                  setStartDate(
                    event.target.value
                  )
                }
                className="
                  h-9
                  w-full
                  sm:w-auto
                "
              />
            </div>

            <div className="
              flex w-full
              flex-col gap-1
              sm:w-auto
            ">
              <label className="
                text-xs
                font-medium
                text-muted-foreground
              ">
                Date de fin
              </label>

              <Input
                type="date"
                value={
                  endDate
                }
                onChange={(
                  event
                ) =>
                  setEndDate(
                    event.target.value
                  )
                }
                className="
                  h-9
                  w-full
                  sm:w-auto
                "
              />
            </div>

            <div className="
              flex w-full
              gap-2
              sm:w-auto
            ">
              <Button
                type="submit"
                size="sm"
                className="
                  h-9
                  flex-1
                  gap-1
                  sm:flex-initial
                "
              >
                <Filter className="
                  h-4 w-4
                " />
                Filtrer
              </Button>

              {(
                startDate ||
                endDate ||
                magasinId ||
                direction
              ) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="
                    h-9
                    flex-1
                    sm:flex-initial
                  "
                  onClick={
                    reinitialiserFiltres
                  }
                >
                  Réinitialiser
                </Button>
              )}
            </div>
          </form>

          {historyActionError && (
            <div className="
              mb-4
              flex items-start
              gap-3
              rounded-xl
              border
              border-destructive/20
              bg-destructive/10
              p-4
              text-sm
              text-destructive
            ">
              <AlertCircle className="
                mt-0.5
                h-5 w-5
                shrink-0
              " />

              <span>
                {historyActionError}
              </span>
            </div>
          )}

          {historyError ? (
            <div className="
              flex items-start
              gap-3
              rounded-xl
              border
              border-destructive/20
              bg-destructive/10
              p-4
              text-sm
              text-destructive
            ">
              <AlertCircle className="
                mt-0.5
                h-5 w-5
                shrink-0
              " />

              <span>
                {historyError}
              </span>
            </div>
          ) : loadingHistory ? (
            <div className="
              flex min-h-[220px]
              items-center
              justify-center
            ">
              <Loader2 className="
                h-8 w-8
                animate-spin
                text-primary
              " />
            </div>
          ) : historique.length === 0 ? (
            <div className="
              flex min-h-[220px]
              flex-col
              items-center
              justify-center
              text-center
            ">
              <div className="
                mb-4
                flex h-14 w-14
                items-center
                justify-center
                rounded-2xl
                bg-muted
              ">
                <Truck className="
                  h-7 w-7
                  text-muted-foreground/50
                " />
              </div>

              <p className="font-semibold">
                Aucun transfert trouvé
              </p>

              <p className="
                mt-1
                text-sm
                text-muted-foreground
              ">
                Modifiez les filtres ou
                créez un nouveau transfert.
              </p>
            </div>
          ) : (
            <>
              <div className="
                grid
                grid-cols-1
                gap-4
                sm:grid-cols-2
                xl:grid-cols-3
              ">
                {historique.map(
                  (transfert) => (
                    <TransfertCard
                      key={
                        transfert.id
                      }
                      transfert={
                        transfert
                      }
                      magasinReferenceId={
                        magasinReferenceHistorique
                      }
                      onOuvrir={
                        setTransfertOuvert
                      }
                      onConfirmer={
                        handleConfirmer
                      }
                      onAnnuler={
                        handleAnnuler
                      }
                    />
                  )
                )}
              </div>

              <Pagination
                page={
                  page
                }
                totalPages={
                  totalPages
                }
                onChange={
                  setPage
                }
              />
            </>
          )}
        </CardContent>
      </Card>

      <TransfertDetailModal
        transfert={
          transfertOuvert
        }
        open={
          Boolean(
            transfertOuvert
          )
        }
        onOpenChange={(
          open
        ) => {
          if (!open) {
            setTransfertOuvert(
              null
            );
          }
        }}
      />

      <style>{`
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

        @media (max-width: 1023px) {
          .scrollbar-thin {
            scrollbar-width: thin;
          }

          .scrollbar-thin::-webkit-scrollbar {
            width: 6px;
          }

          .scrollbar-thin::-webkit-scrollbar-thumb {
            border-radius: 9999px;
          }
        }
      `}</style>
    </div>
  );
}