import { useEffect, useState } from 'react';
import { vitrineApi } from '@/api/vitrine';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

import {
  Loader2,
  Package,
  Filter,
  ArrowRight,
  ShoppingBasket,
  Sparkles,
} from 'lucide-react';

export default function ProduitsPublicPage() {
  const [produits, setProduits] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categorieActive, setCategorieActive] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    vitrineApi
      .categories()
      .then((data) => {
        setCategories(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        setCategories([]);
      });
  }, []);

  useEffect(() => {
    let actif = true;

    setLoading(true);

    vitrineApi
      .produits(categorieActive || undefined)
      .then((data) => {
        if (actif) {
          setProduits(Array.isArray(data) ? data : []);
        }
      })
      .catch(() => {
        if (actif) {
          setProduits([]);
        }
      })
      .finally(() => {
        if (actif) {
          setLoading(false);
        }
      });

    return () => {
      actif = false;
    };
  }, [categorieActive]);

  const formatPrix = (prix) => {
    const valeur = Number.parseFloat(prix);

    if (Number.isNaN(valeur)) {
      return '—';
    }

    return valeur.toLocaleString('fr-FR');
  };

  return (
    <div className="min-h-screen bg-background">

      {/* =====================================================
          HERO
      ===================================================== */}
      <section className="
        relative
        overflow-hidden
        bg-primary
        text-primary-foreground
      ">

        <div className="
          absolute
          -top-40
          -right-40
          w-[420px]
          h-[420px]
          rounded-full
          bg-white/10
          blur-3xl
        " />

        <div className="
          absolute
          -bottom-40
          -left-40
          w-[420px]
          h-[420px]
          rounded-full
          bg-white/10
          blur-3xl
        " />

        <div className="
          relative
          max-w-6xl
          mx-auto
          px-6
          py-20
          md:py-28
          text-center
        ">

          <div className="
            inline-flex
            items-center
            gap-2
            px-4
            py-2
            rounded-full
            bg-white/10
            border
            border-white/20
            backdrop-blur
            text-sm
            font-semibold
            animate-[fadeInUp_0.6s_ease-out]
          ">
            <ShoppingBasket className="w-4 h-4" />
            Catalogue CMDS
          </div>

          <h1 className="
            mt-7
            text-4xl
            sm:text-5xl
            md:text-6xl
            font-black
            tracking-tight
            animate-[fadeInUp_0.8s_ease-out]
          ">
            Nos produits
            <span className="block text-white/75">
              pour tous vos besoins.
            </span>
          </h1>

          <p className="
            mt-5
            max-w-2xl
            mx-auto
            text-lg
            text-primary-foreground/75
            leading-relaxed
            animate-[fadeInUp_1s_ease-out]
          ">
            Découvrez notre sélection de produits disponibles
            en détail et en gros.
          </p>

        </div>
      </section>


      {/* =====================================================
          CONTENU
      ===================================================== */}
      <main className="max-w-6xl mx-auto px-6 py-16 md:py-20">

        {/* FILTRES */}

        <div className="mb-10">

          <div className="
            flex
            items-center
            gap-2
            mb-4
          ">
            <Filter className="w-4 h-4 text-primary" />

            <span className="
              text-sm
              font-bold
              uppercase
              tracking-wider
            ">
              Filtrer les produits
            </span>
          </div>

          <div className="
            flex
            gap-2
            overflow-x-auto
            pb-2
            [scrollbar-width:none]
            [&::-webkit-scrollbar]:hidden
          ">

            <button
              type="button"
              onClick={() => setCategorieActive('')}
              className={`
                shrink-0
                px-5
                py-2.5
                rounded-full
                text-sm
                font-bold

                transition-all
                duration-300

                active:scale-95

                ${
                  categorieActive === ''
                    ? `
                      bg-primary
                      text-primary-foreground
                      shadow-lg
                      shadow-primary/20
                      scale-[1.02]
                    `
                    : `
                      bg-muted
                      text-muted-foreground
                      hover:bg-primary/10
                      hover:text-primary
                    `
                }
              `}
            >
              Tous
            </button>

            {categories.map((categorie) => (

              <button
                key={categorie}
                type="button"
                onClick={() => setCategorieActive(categorie)}
                className={`
                  shrink-0
                  px-5
                  py-2.5
                  rounded-full
                  text-sm
                  font-bold

                  transition-all
                  duration-300

                  active:scale-95

                  ${
                    categorieActive === categorie
                      ? `
                        bg-primary
                        text-primary-foreground
                        shadow-lg
                        shadow-primary/20
                        scale-[1.02]
                      `
                      : `
                        bg-muted
                        text-muted-foreground
                        hover:bg-primary/10
                        hover:text-primary
                      `
                  }
                `}
              >
                {categorie}
              </button>

            ))}

          </div>

        </div>


        {/* LOADING */}

        {loading ? (

          <div className="
            flex
            flex-col
            items-center
            justify-center
            py-24
          ">

            <div className="
              w-16
              h-16
              rounded-2xl
              bg-primary/10
              flex
              items-center
              justify-center
            ">
              <Loader2 className="
                w-7
                h-7
                text-primary
                animate-spin
              " />
            </div>

            <p className="mt-5 font-semibold">
              Chargement des produits...
            </p>

          </div>

        ) : produits.length === 0 ? (

          <div className="
            max-w-xl
            mx-auto
            text-center
            py-20
          ">

            <Package className="
              w-14
              h-14
              mx-auto
              text-muted-foreground/30
            " />

            <h2 className="mt-5 text-xl font-bold">
              Aucun produit trouvé
            </h2>

            <p className="
              mt-2
              text-sm
              text-muted-foreground
            ">
              Aucun produit n'est disponible dans cette catégorie.
            </p>

          </div>

        ) : (

          <div className="
            grid
            grid-cols-1
            sm:grid-cols-2
            lg:grid-cols-3
            gap-6
          ">

            {produits.map((produit, index) => (

              <Card
                key={produit.id}
                className="
                  group
                  rounded-2xl
                  border
                  bg-card
                  shadow-sm

                  opacity-0
                  animate-[cardReveal_0.6s_ease-out_forwards]

                  transition-all
                  duration-500

                  hover:-translate-y-2
                  hover:shadow-2xl
                  hover:border-primary/30

                  active:scale-[0.98]
                "
                style={{
                  animationDelay: `${index * 70}ms`,
                }}
              >

                <CardContent className="p-6">

                  <div className="
                    flex
                    items-start
                    justify-between
                    gap-4
                  ">

                    <div className="
                      w-14
                      h-14
                      rounded-2xl
                      bg-primary/10
                      flex
                      items-center
                      justify-center

                      transition-all
                      duration-400

                      group-hover:bg-primary
                      group-hover:scale-110

                      group-active:bg-primary
                    ">
                      <Package className="
                        w-7
                        h-7
                        text-primary

                        group-hover:text-primary-foreground
                        group-active:text-primary-foreground
                      " />
                    </div>

                    {produit.categorie && (
                      <Badge
                        variant="secondary"
                        className="
                          rounded-full
                          transition-all
                          duration-300
                          group-hover:bg-primary/10
                          group-hover:text-primary
                        "
                      >
                        {produit.categorie}
                      </Badge>
                    )}

                  </div>


                  <h2 className="
                    mt-6
                    text-xl
                    font-black
                    tracking-tight
                  ">
                    {produit.nom}
                  </h2>


                  <div className="mt-6 space-y-3">

                    <div className="
                      rounded-xl
                      bg-muted/50
                      p-4
                      transition-colors
                      group-hover:bg-primary/5
                    ">

                      <div className="
                        flex
                        items-center
                        justify-between
                        gap-4
                      ">
                        <span className="
                          text-sm
                          text-muted-foreground
                        ">
                          Détail
                        </span>

                        <span className="
                          font-black
                          text-primary
                        ">
                          {formatPrix(produit.prixVenteDetail)} F
                        </span>
                      </div>

                      <p className="
                        mt-1
                        text-xs
                        text-muted-foreground
                      ">
                        / {produit.uniteDetail}
                      </p>

                    </div>


                    <div className="
                      rounded-xl
                      bg-primary/5
                      border
                      border-primary/10
                      p-4
                    ">

                      <div className="
                        flex
                        items-center
                        justify-between
                        gap-4
                      ">
                        <span className="
                          text-sm
                          text-muted-foreground
                        ">
                          Gros
                        </span>

                        <span className="
                          font-black
                          text-primary
                        ">
                          {formatPrix(produit.prixVenteGros)} F
                        </span>
                      </div>

                      <p className="
                        mt-1
                        text-xs
                        text-muted-foreground
                      ">
                        / {produit.uniteGros}
                      </p>

                    </div>

                  </div>


                  <div className="
                    mt-6
                    flex
                    items-center
                    justify-between
                    text-xs
                    text-muted-foreground
                  ">
                    <span>
                      Disponible chez CMDS
                    </span>

                    <ArrowRight className="
                      w-4
                      h-4
                      text-primary

                      transition-transform
                      duration-300

                      group-hover:translate-x-1
                      group-active:translate-x-1
                    " />
                  </div>

                </CardContent>

              </Card>

            ))}

          </div>

        )}

      </main>


      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes cardReveal {
          from {
            opacity: 0;
            transform: translateY(25px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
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