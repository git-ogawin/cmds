import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { vitrineApi } from '@/api/vitrine';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  MapPin,
  Snowflake,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Sparkles,
  ShoppingBasket,
  ChevronRight,
  LogIn,
} from 'lucide-react';
import hero from '@/assets/hero.png';

/**
 * ============================================================
 * PRODUITS MIS EN AVANT
 * ============================================================
 *
 * Les produits de la vitrine sont volontairement statiques.
 * Tu contrôles donc directement :
 * - le nom
 * - l'image
 * - l'ordre d'affichage
 *
 * Les images doivent être placées dans :
 * public/images/produits/
 */
const PRODUITS_VITRINE = [
  {
    id: 'poulet',
    nom: 'Poulet',
    image: '/images/poulet.jpeg',
    description: 'Poulet de qualité pour vos repas.',
  },
  {
    id: 'tilapia',
    nom: 'Tilapia',
    image: '/images/tilapia.jpg',
    description: 'Tilapia soigneusement sélectionné.',
  },
  {
    id: 'poisson',
    nom: 'Poisson',
    image: '/images/poisson.jpeg',
    description: 'Une sélection de poissons surgelés.',
  },
  {
    id: 'saucisse',
    nom: 'Saucisse',
    image: '/imagessaucisse.jpeg',
    description: 'Des saucisses pour toutes vos envies.',
  },
  {
    id: 'aile',
    nom: 'Aile',
    image: '/images/ailes.jpeg',
    description: 'Ailes de poulet sélectionnées.',
  },
  {
    id: 'gesier',
    nom: 'Gésier',
    image: '/images/gesier.jpeg',
    description: 'Gésiers prêts à intégrer vos recettes.',
  },
  {
    id: 'cuisse',
    nom: 'Cuisse',
    image: '/images/cuisse.jpeg',
    description: 'Cuisses de poulet de qualité.',
  },
];

const ATOUTS = [
  {
    icon: Snowflake,
    titre: 'Chaîne du froid maîtrisée',
    texte:
      "Nos produits surgelés sont conservés dans des conditions adaptées, de l'entrepôt jusqu'au point de vente.",
  },
  {
    icon: ShieldCheck,
    titre: 'Qualité sélectionnée',
    texte:
      'Nous sélectionnons avec exigence nos produits afin de proposer une qualité constante à nos clients.',
  },
  {
    icon: ShoppingBasket,
    titre: 'Gros & détail',
    texte:
      'Que vous soyez particulier, restaurant ou professionnel, nous proposons des solutions adaptées à vos besoins.',
  },
];

export default function AccueilPage() {
 const [magasins, setMagasins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [nombreProduits, setNombreProduits] = useState(null);

  const produitsRef = useRef(null);
  const [produitsEnPause, setProduitsEnPause] = useState(false);

  

  /**
   * ============================================================
   * CHARGEMENT DES MAGASINS
   * ============================================================
   *
   * Les magasins restent dynamiques.
   * Seuls les produits de la vitrine sont désormais statiques.
   */
  useEffect(() => {
    let actif = true;

    vitrineApi
      .magasins()
      .then((data) => {
        if (actif) {
          setMagasins(Array.isArray(data) ? data : []);
        }
      })
      .catch(() => {
        if (actif) {
          setMagasins([]);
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
  }, []);

  /**
 * ============================================================
 * CHARGEMENT DU NOMBRE DE PRODUITS
 * ============================================================
 *
 * Récupère les produits enregistrés en base de données.
 * Affiche le nombre total augmenté de 10.
 */
useEffect(() => {
  let actif = true;

  vitrineApi
    .produits()
    .then((data) => {
      if (!actif) return;

      const produits = Array.isArray(data) ? data : [];

      setNombreProduits(produits.length + 10);
    })
    .catch((error) => {
      console.error('Erreur lors du chargement des produits :', error);

      if (actif) {
        setNombreProduits(null);
      }
    });

  return () => {
    actif = false;
  };
}, []);

  /**
   * ============================================================
   * DÉFILEMENT AUTOMATIQUE DES PRODUITS
   * ============================================================
   *
   * Le carrousel avance automatiquement.
   * Dès que l'utilisateur passe dessus, le défilement s'arrête.
   */
  useEffect(() => {
    if (produitsEnPause) return;

    const interval = setInterval(() => {
      const container = produitsRef.current;

      if (!container) return;

      const maxScroll =
        container.scrollWidth - container.clientWidth;

      // Si on arrive à la fin, on revient doucement au début.
      if (container.scrollLeft >= maxScroll - 10) {
        container.scrollTo({
          left: 0,
          behavior: 'smooth',
        });
        return;
      }

      container.scrollBy({
        left: 300,
        behavior: 'smooth',
      });
    }, 3500);

    return () => clearInterval(interval);
  }, [produitsEnPause]);

  /**
   * ============================================================
   * NAVIGATION MANUELLE
   * ============================================================
   */
  const faireDefiler = (direction) => {
    const container = produitsRef.current;

    if (!container) return;

    const distance = Math.min(
      340,
      container.clientWidth * 0.8
    );

    container.scrollBy({
      left: direction === 'gauche' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  return (
    <div className="overflow-hidden">

      {/* ======================================================
          HERO
      ====================================================== */}
      <section className="relative min-h-[620px] md:min-h-[680px] flex items-center overflow-hidden bg-primary text-primary-foreground">

        {/* Image de fond */}
        <div className="absolute inset-0">
          <img
            src={hero}
            alt=""
            className="h-full w-full object-cover scale-105"
          />

          <div className="absolute inset-0 bg-gradient-to-r from-primary via-primary/85 to-primary/40" />

          <div className="absolute inset-0 bg-gradient-to-t from-primary/80 via-transparent to-transparent" />
        </div>

        {/* Décoration */}
        <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-40 -left-20 w-96 h-96 rounded-full bg-white/10 blur-3xl" />

        <div className="relative z-10 max-w-6xl w-full mx-auto px-6 py-24 md:py-32">

          <div className="max-w-3xl">

            {/* Petit badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 backdrop-blur-md text-sm font-medium mb-7 animate-[fadeIn_0.8s_ease-out]">
              <Sparkles className="w-4 h-4" />
              <span>Qualité • Fraîcheur • Proximité</span>
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black tracking-tight leading-[1.05]">
              Le goût de la
              <span className="block text-white/90">
                qualité.
              </span>
            </h1>

            <p className="mt-7 text-lg md:text-xl text-primary-foreground/85 max-w-2xl leading-relaxed">
              CMDS Sarl vous accompagne avec une sélection de
              produits surgelés de qualité, disponibles en gros
              et au détail dans nos magasins.
            </p>

         <div className="mt-10 flex flex-col sm:flex-row sm:flex-wrap items-center gap-4">

            {/* Découvrir les produits */}
            <Button
              asChild
              size="lg"
              variant="secondary"
              className="h-12 w-full sm:w-auto px-7 rounded-xl font-semibold shadow-xl hover:scale-[1.03] transition-transform"
            >
              <Link
                to="/produits"
                className="!flex !flex-row !items-center !justify-center !flex-nowrap gap-2"
              >
                <ArrowRight className="w-5 h-5 shrink-0" />
                <span className="whitespace-nowrap">Découvrir nos produits</span>
              </Link>
            </Button>

            {/* Trouver un magasin */}
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-12 w-full sm:w-auto px-7 rounded-xl border-white/30 bg-white/5 text-white hover:bg-white/15 hover:text-white backdrop-blur-sm"
            >
              <Link
                to="/magasins"
                className="!flex !flex-row !items-center !justify-center !flex-nowrap gap-2"
              >
                <MapPin className="w-5 h-5 shrink-0" />
                <span className="whitespace-nowrap">Trouver un magasin</span>
              </Link>
            </Button>

            {/* Se connecter */}
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-12 w-full sm:w-auto px-7 rounded-xl border-white/40 bg-white/10 text-white hover:bg-white hover:text-primary backdrop-blur-sm transition-all"
            >
              <Link
                to="/login"
                aria-label="Accéder à la connexion CMDS"
                className="!flex !flex-row !items-center !justify-center !flex-nowrap gap-2"
              >
                <LogIn className="w-5 h-5 shrink-0" />
                <span className="whitespace-nowrap">Se connecter</span>
              </Link>
            </Button>

          </div>

            {/* Mini statistiques */}
            <div className="mt-12 flex flex-wrap gap-8 text-sm">
              <div>
                <p className="text-2xl font-bold">Gros</p>
                <p className="text-white/60">Professionnels</p>
              </div>

              <div className="w-px h-10 bg-white/20 hidden sm:block" />

              <div>
                <p className="text-2xl font-bold">Détail</p>
                <p className="text-white/60">Particuliers</p>
              </div>

              <div className="w-px h-10 bg-white/20 hidden sm:block" />

              <div>
                <p className="text-2xl font-bold tabular-nums">
                  {nombreProduits === null ? '—' : `${nombreProduits}+`}
                </p>
                <p className="text-white/60">Produits disponibles</p>
              </div>
            </div>

          </div>
        </div>
      </section>


      {/* ======================================================
          PRODUITS VEDETTES
      ====================================================== */}
      <section className="relative py-20 md:py-24 bg-background">

        <div className="max-w-6xl mx-auto px-6">

          {/* En-tête */}
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">

            <div>
              <div className="inline-flex items-center gap-2 text-primary text-sm font-semibold uppercase tracking-wider mb-3">
                <span className="w-8 h-[2px] bg-primary rounded-full" />
                Notre sélection
              </div>

              <h2 className="text-3xl md:text-4xl font-black tracking-tight">
                Nos produits
                <span className="text-primary"> vedettes</span>
              </h2>

              <p className="mt-3 text-muted-foreground max-w-xl">
                Découvrez une sélection de produits disponibles
                dans nos points de vente.
              </p>
            </div>

            {/* Navigation du carrousel */}
            <div className="flex items-center gap-2">

              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => faireDefiler('gauche')}
                aria-label="Produits précédents"
                className="rounded-full w-11 h-11 hover:bg-primary hover:text-primary-foreground transition-all"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>

              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => faireDefiler('droite')}
                aria-label="Produits suivants"
                className="rounded-full w-11 h-11 hover:bg-primary hover:text-primary-foreground transition-all"
              >
                <ArrowRight className="w-5 h-5" />
              </Button>

              <Button
                asChild
                variant="ghost"
                className="ml-2 hidden sm:flex"
              >
                <Link to="/produits">
                  Voir tout
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Link>
              </Button>

            </div>
          </div>


          {/* Carrousel */}
          <div
            className="relative"
            onMouseEnter={() => setProduitsEnPause(true)}
            onMouseLeave={() => setProduitsEnPause(false)}
            onTouchStart={() => setProduitsEnPause(true)}
            onTouchEnd={() => {
              setTimeout(() => setProduitsEnPause(false), 2500);
            }}
          >

            {/* Dégradé gauche */}
            <div className="pointer-events-none absolute z-10 left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-background to-transparent" />

            <div
              ref={produitsRef}
              className="flex gap-5 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-5 px-1 scrollbar-hide"
              style={{
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
              }}
            >

              {PRODUITS_VITRINE.map((produit) => (
                <Card
                  key={produit.id}
                  className="
                    group
                    relative
                    shrink-0
                    w-[260px]
                    sm:w-[280px]
                    md:w-[300px]
                    overflow-hidden
                    rounded-2xl
                    border
                    bg-card
                    shadow-sm
                    snap-start
                    transition-all
                    duration-500
                    hover:-translate-y-2
                    hover:shadow-2xl
                    hover:border-primary/30
                  "
                >

                  {/* Image */}
                  <div className="relative h-[230px] overflow-hidden bg-muted">

                    <img
                      src={produit.image}
                      alt={produit.nom}
                      loading="lazy"
                      className="
                        h-full
                        w-full
                        object-cover
                        transition-transform
                        duration-700
                        ease-out
                        group-hover:scale-110
                      "
                    />

                    {/* Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent opacity-70 group-hover:opacity-90 transition-opacity duration-500" />

                    {/* Badge */}
                    <div className="absolute top-4 left-4">
                      <span className="inline-flex items-center px-3 py-1.5 rounded-full bg-white/90 backdrop-blur-md text-xs font-bold text-foreground shadow-lg">
                        CMDS
                      </span>
                    </div>

                    {/* Nom sur l'image */}
                    <div className="absolute bottom-4 left-5 right-5">

                      <h3 className="text-2xl font-black text-white tracking-tight">
                        {produit.nom}
                      </h3>

                    </div>

                  </div>

                  {/* Contenu */}
                  <CardContent className="p-5">

                    <p className="text-sm text-muted-foreground leading-relaxed min-h-[40px]">
                      {produit.description}
                    </p>

                    <Link
                      to="/produits"
                      className="
                        mt-4
                        flex
                        items-center
                        justify-between
                        text-sm
                        font-semibold
                        text-primary
                        group/link
                      "
                    >
                      <span>Découvrir</span>

                      <span className="
                        flex
                        items-center
                        justify-center
                        w-8
                        h-8
                        rounded-full
                        bg-primary/10
                        transition-all
                        duration-300
                        group-hover/link:bg-primary
                        group-hover/link:text-primary-foreground
                      ">
                        <ArrowRight className="w-4 h-4 transition-transform group-hover/link:translate-x-0.5" />
                      </span>
                    </Link>

                  </CardContent>

                </Card>
              ))}

            </div>

            {/* Dégradé droit */}
            <div className="pointer-events-none absolute z-10 right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-background to-transparent" />

          </div>

          {/* Indication mobile */}
          <div className="mt-4 flex justify-center sm:hidden">
            <p className="text-xs text-muted-foreground flex items-center gap-2">
              <ArrowLeft className="w-3 h-3" />
              Faites glisser pour découvrir
              <ArrowRight className="w-3 h-3" />
            </p>
          </div>

        </div>
      </section>


      {/* ======================================================
          ATOUTS
      ====================================================== */}
      <section className="relative py-20 md:py-24 bg-muted/30">

        <div className="max-w-6xl mx-auto px-6">

          <div className="text-center max-w-2xl mx-auto mb-12">

            <div className="inline-flex items-center gap-2 text-primary text-sm font-semibold uppercase tracking-wider mb-3">
              <span className="w-8 h-[2px] bg-primary rounded-full" />
              Pourquoi CMDS
              <span className="w-8 h-[2px] bg-primary rounded-full" />
            </div>

            <h2 className="text-3xl md:text-4xl font-black tracking-tight">
              Une expérience pensée
              <span className="text-primary"> pour vous</span>
            </h2>

            <p className="mt-4 text-muted-foreground">
              Notre priorité : proposer des produits de qualité
              avec un service simple, accessible et professionnel.
            </p>

          </div>


          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

            {ATOUTS.map((a, index) => (
              <Card
                key={a.titre}
                className="
                  group
                  border-none
                  bg-background
                  shadow-sm
                  hover:shadow-xl
                  transition-all
                  duration-500
                  hover:-translate-y-2
                "
              >

                <CardContent className="p-7">

                  <div className="flex items-start gap-5">

                    <div className="
                      shrink-0
                      w-14
                      h-14
                      rounded-2xl
                      bg-primary/10
                      flex
                      items-center
                      justify-center
                      transition-all
                      duration-500
                      group-hover:bg-primary
                      group-hover:scale-110
                    ">
                      <a.icon className="
                        w-7
                        h-7
                        text-primary
                        transition-colors
                        duration-500
                        group-hover:text-primary-foreground
                      " />
                    </div>

                    <div>
                      <div className="text-xs font-bold text-primary mb-1">
                        0{index + 1}
                      </div>

                      <h3 className="font-bold text-lg">
                        {a.titre}
                      </h3>

                      <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                        {a.texte}
                      </p>
                    </div>

                  </div>

                </CardContent>

              </Card>
            ))}

          </div>

        </div>
      </section>


      {/* ======================================================
          MAGASINS
      ====================================================== */}
      <section className="relative py-20 md:py-24 bg-background">

        <div className="max-w-6xl mx-auto px-6">

          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5 mb-10">

            <div>

              <div className="inline-flex items-center gap-2 text-primary text-sm font-semibold uppercase tracking-wider mb-3">
                <MapPin className="w-4 h-4" />
                Nos points de vente
              </div>

              <h2 className="text-3xl md:text-4xl font-black tracking-tight">
                Retrouvez-nous
                <span className="text-primary"> près de chez vous</span>
              </h2>

              <p className="mt-3 text-muted-foreground">
                Découvrez nos magasins et trouvez le point de vente
                le plus proche.
              </p>

            </div>

            <Button
              asChild
              variant="outline"
              className="w-fit"
            >
              <Link to="/magasins">
                Tous les magasins
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </Button>

          </div>


          {loading ? (

            <div className="flex justify-center py-16">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>

          ) : magasins.length === 0 ? (

            <div className="rounded-2xl border border-dashed p-10 text-center">
              <MapPin className="w-10 h-10 mx-auto text-muted-foreground/40 mb-3" />

              <p className="font-medium">
                Aucun magasin disponible
              </p>

              <p className="text-sm text-muted-foreground mt-1">
                La liste de nos points de vente sera bientôt disponible.
              </p>
            </div>

          ) : (

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">

              {magasins.slice(0, 3).map((m) => (

                <Card
                  key={m.id}
                  className="
                    group
                    overflow-hidden
                    border
                    hover:border-primary/30
                    hover:shadow-xl
                    transition-all
                    duration-500
                    hover:-translate-y-1
                  "
                >

                  <CardContent className="p-6">

                    <div className="
                      w-12
                      h-12
                      rounded-xl
                      bg-primary/10
                      flex
                      items-center
                      justify-center
                      mb-5
                      transition-all
                      duration-300
                      group-hover:bg-primary
                    ">
                      <MapPin className="
                        w-6
                        h-6
                        text-primary
                        group-hover:text-primary-foreground
                        transition-colors
                      " />
                    </div>

                    <h3 className="font-bold text-lg">
                      {m.nom}
                    </h3>

                    {m.adresse && (
                      <p className="mt-3 text-sm text-muted-foreground flex items-start gap-2 leading-relaxed">
                        <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
                        {m.adresse}
                      </p>
                    )}

                    <Link
                      to="/magasins"
                      className="
                        mt-5
                        inline-flex
                        items-center
                        gap-1
                        text-sm
                        font-semibold
                        text-primary
                        hover:gap-2
                        transition-all
                      "
                    >
                      Voir le magasin
                      <ArrowRight className="w-4 h-4" />
                    </Link>

                  </CardContent>

                </Card>

              ))}

            </div>

          )}

        </div>

      </section>


      {/* ======================================================
          CTA CONTACT
      ====================================================== */}
      <section className="relative overflow-hidden bg-primary text-primary-foreground">

        {/* Décorations */}
        <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-white/10 blur-3xl" />

        <div className="relative max-w-4xl mx-auto px-6 py-20 md:py-24 text-center">

          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white/10 border border-white/20 mb-6">
            <Sparkles className="w-7 h-7" />
          </div>

          <h2 className="text-3xl md:text-4xl font-black tracking-tight">
            Une question ou un besoin particulier ?
          </h2>

          <p className="mt-4 text-primary-foreground/75 max-w-xl mx-auto leading-relaxed">
            Notre équipe est à votre disposition pour vous accompagner,
            que vous soyez particulier ou professionnel.
          </p>

          <Button
            asChild
            size="lg"
            variant="secondary"
            className="
              mt-8
              h-12
              px-8
              rounded-xl
              font-semibold
              shadow-xl
              hover:scale-105
              transition-transform
            "
          >
            <Link to="/contact">
              Nous contacter
              <ArrowRight className="w-5 h-5 ml-2" />
            </Link>
          </Button>

        </div>

      </section>


      {/* ======================================================
          ANIMATIONS CSS LOCALES
      ====================================================== */}
      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            scroll-behavior: auto !important;
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

    </div>
  );
}
