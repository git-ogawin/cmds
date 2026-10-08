import { useEffect, useState } from 'react';
import { vitrineApi } from '@/api/vitrine';
import { Card, CardContent } from '@/components/ui/card';

import {
  MapPin,
  Phone,
  Loader2,
  Store,
  ArrowRight,
  Navigation,
  Sparkles,
} from 'lucide-react';

export default function MagasinsPublicPage() {
  const [magasins, setMagasins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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
          setError(
            'Impossible de charger la liste des magasins pour le moment.'
          );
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
            <Store className="w-4 h-4" />
            Nos points de vente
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
            Retrouvez CMDS
            <span className="block text-white/75">
              près de chez vous.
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
            Découvrez nos magasins et trouvez facilement
            le point de vente CMDS Sarl le plus proche.
          </p>

        </div>
      </section>


      {/* =====================================================
          MAGASINS
      ===================================================== */}
      <main className="max-w-6xl mx-auto px-6 py-16 md:py-20">

        {loading ? (

          <div className="
            flex
            flex-col
            items-center
            justify-center
            py-24
            text-center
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
              Chargement des magasins...
            </p>

            <p className="mt-1 text-sm text-muted-foreground">
              Nous récupérons nos points de vente.
            </p>
          </div>

        ) : error ? (

          <div className="
            max-w-xl
            mx-auto
            rounded-2xl
            border
            border-destructive/20
            bg-destructive/5
            p-8
            text-center

            animate-[fadeInUp_0.5s_ease-out]
          ">

            <div className="
              w-14
              h-14
              mx-auto
              rounded-2xl
              bg-destructive/10
              flex
              items-center
              justify-center
            ">
              <MapPin className="w-7 h-7 text-destructive" />
            </div>

            <h2 className="mt-5 font-bold text-lg">
              Impossible de charger les magasins
            </h2>

            <p className="mt-2 text-sm text-muted-foreground">
              {error}
            </p>

          </div>

        ) : magasins.length === 0 ? (

          <div className="
            max-w-xl
            mx-auto
            rounded-2xl
            border
            border-dashed
            p-10
            text-center
          ">

            <Store className="
              w-12
              h-12
              mx-auto
              text-muted-foreground/40
            " />

            <h2 className="mt-5 font-bold text-lg">
              Aucun magasin disponible
            </h2>

            <p className="
              mt-2
              text-sm
              text-muted-foreground
            ">
              Nos points de vente seront bientôt disponibles.
            </p>

          </div>

        ) : (

          <>

            <div className="
              flex
              items-end
              justify-between
              gap-5
              mb-8
            ">

              <div>
                <span className="
                  text-primary
                  text-sm
                  font-bold
                  uppercase
                  tracking-wider
                ">
                  Notre réseau
                </span>

                <h2 className="
                  mt-2
                  text-3xl
                  md:text-4xl
                  font-black
                ">
                  Nos magasins
                </h2>
              </div>

              <div className="
                hidden
                sm:flex
                items-center
                gap-2
                text-sm
                text-muted-foreground
              ">
                <MapPin className="w-4 h-4 text-primary" />
                {magasins.length} point
                {magasins.length > 1 ? 's' : ''} de vente
              </div>

            </div>


            <div className="
              grid
              grid-cols-1
              sm:grid-cols-2
              lg:grid-cols-3
              gap-6
            ">

              {magasins.map((magasin, index) => (

                <Card
                  key={magasin.id}
                  className="
                    group
                    overflow-hidden
                    rounded-2xl
                    border
                    bg-card
                    shadow-sm

                    opacity-0
                    animate-[cardReveal_0.6s_ease-out_forwards]

                    transition-all
                    duration-500
                    ease-out

                    hover:-translate-y-2
                    hover:shadow-2xl
                    hover:border-primary/30

                    active:scale-[0.98]
                  "
                  style={{
                    animationDelay: `${index * 100}ms`,
                  }}
                >

                  <CardContent className="p-7">

                    <div className="
                      flex
                      items-start
                      justify-between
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
                        group-active:scale-105
                      ">
                        <MapPin className="
                          w-7
                          h-7
                          text-primary

                          transition-colors
                          duration-300

                          group-hover:text-primary-foreground
                          group-active:text-primary-foreground
                        " />
                      </div>

                      <span className="
                        text-xs
                        font-bold
                        text-muted-foreground
                      ">
                        CMDS
                      </span>

                    </div>

                    <h3 className="
                      mt-6
                      text-xl
                      font-black
                      tracking-tight
                    ">
                      {magasin.nom}
                    </h3>

                    {magasin.adresse && (
                      <div className="
                        mt-4
                        flex
                        items-start
                        gap-3
                        text-sm
                        text-muted-foreground
                      ">
                        <Navigation className="
                          w-4
                          h-4
                          mt-0.5
                          shrink-0
                          text-primary
                        " />

                        <span>
                          {magasin.adresse}
                        </span>
                      </div>
                    )}

                    {magasin.telephone && (
                      <a
                        href={`tel:${magasin.telephone}`}
                        className="
                          mt-5
                          flex
                          items-center
                          gap-2
                          w-fit
                          text-sm
                          font-bold
                          text-primary

                          transition-all

                          hover:gap-3
                          active:scale-95
                        "
                      >
                        <Phone className="w-4 h-4" />
                        {magasin.telephone}
                      </a>
                    )}

                    <div className="
                      mt-6
                      pt-5
                      border-t
                      flex
                      items-center
                      justify-between
                    ">

                      <span className="
                        text-xs
                        text-muted-foreground
                      ">
                        Point de vente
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

          </>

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