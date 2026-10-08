import { useEffect, useState } from 'react';
import { Outlet, Link, NavLink } from 'react-router-dom';
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Menu,
  MapPin,
  Mail,
  Phone,
  ArrowRight,
  ChevronRight,
} from 'lucide-react';

const LIENS_NAV = [
  { to: '/', label: 'Accueil' },
  { to: '/magasins', label: 'Magasins' },
  { to: '/produits', label: 'Produits' },
  { to: '/contact', label: 'Contact' },
];

/**
 * Icône Facebook en SVG.
 * On évite lucide-react ici car les icônes de réseaux sociaux
 * ne sont pas disponibles dans toutes les versions de Lucide.
 */
function FacebookIcon({ className = '' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.6 1.6-1.6h1.7V3.8c-.3 0-1.3-.1-2.4-.1-2.4 0-4.1 1.5-4.1 4.2V10H7.5v3h2.8v8h3.2Z" />
    </svg>
  );
}

/**
 * Icône Instagram en SVG.
 * Cela supprime définitivement l'erreur :
 * "lucide-react doesn't provide an export named Instagram"
 */
function InstagramIcon({ className = '' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default function PublicLayout() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOuvert, setMenuOuvert] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
    };

    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-background">

      {/* =========================================================
          HEADER
      ========================================================= */}
      <header
        className={`
          sticky top-0 z-50 w-full
          border-b transition-all duration-300
          ${
            scrolled
              ? 'bg-background/90 backdrop-blur-xl shadow-lg border-border/70'
              : 'bg-background border-border/50'
          }
        `}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-16 md:h-[72px] flex items-center justify-between">

            {/* LOGO */}
            <Link
              to="/"
              className="flex items-center gap-3 group shrink-0"
              onClick={() => setMenuOuvert(false)}
            >
              <div
                className="
                  relative flex items-center justify-center
                  h-10 w-10 md:h-11 md:w-11
                  rounded-xl overflow-hidden
                  bg-primary/10
                  ring-1 ring-primary/10
                  group-hover:ring-primary/30
                  transition-all duration-300
                  group-hover:scale-105
                "
              >
                <img
                  src="/images/logo.png"
                  alt="CMDS Sarl"
                  className="h-full w-full object-contain p-1"
                />
              </div>

              <div className="hidden sm:block">
                <span className="block font-extrabold text-lg leading-none tracking-tight">
                  CMDS
                </span>
                <span className="block text-[10px] font-medium tracking-[0.18em] uppercase text-muted-foreground mt-1">
                  Sarl
                </span>
              </div>
            </Link>

            {/* NAVIGATION DESKTOP */}
            <nav className="hidden md:flex items-center gap-1">
              {LIENS_NAV.map((lien) => (
                <NavLink
                  key={lien.to}
                  to={lien.to}
                  end={lien.to === '/'}
                  className={({ isActive }) => `
                    relative px-4 py-2.5
                    rounded-lg
                    text-sm font-semibold
                    transition-all duration-200
                    ${
                      isActive
                        ? 'text-primary bg-primary/8'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
                    }
                  `}
                >
                  {({ isActive }) => (
                    <span className="relative flex items-center gap-1.5">
                      {lien.label}

                      {isActive && (
                        <span
                          className="
                            absolute
                            -bottom-[7px]
                            left-1/2
                            -translate-x-1/2
                            w-1 h-1
                            rounded-full
                            bg-primary
                          "
                        />
                      )}
                    </span>
                  )}
                </NavLink>
              ))}
            </nav>


            {/* MENU MOBILE */}
            <Sheet
              open={menuOuvert}
              onOpenChange={setMenuOuvert}
            >
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="
                    md:hidden
                    rounded-xl
                    h-10 w-10
                    border-border
                    hover:bg-primary/5
                    hover:border-primary/30
                    transition-all
                  "
                  aria-label="Ouvrir le menu"
                >
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>

              <SheetContent
                side="right"
                className="
                  w-[85vw] max-w-sm
                  p-0
                  bg-background
                "
              >
                {/* En-tête du menu */}
                <div className="px-6 pt-7 pb-5 border-b">
                  <Link
                    to="/"
                    onClick={() => setMenuOuvert(false)}
                    className="flex items-center gap-3"
                  >
                    <div className="h-11 w-11 rounded-xl bg-primary/10 p-1.5">
                      <img
                        src="/images/logo.png"
                        alt="CMDS Sarl"
                        className="h-full w-full object-contain"
                      />
                    </div>

                    <div>
                      <div className="font-extrabold text-lg">
                        CMDS Sarl
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Honorez l'Afrique Dans la Grandeur
                      </div>
                    </div>
                  </Link>
                </div>

                {/* Navigation */}
                <nav className="px-4 py-6 flex flex-col gap-1">
                  <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                    Navigation
                  </p>

                  {LIENS_NAV.map((lien) => (
                    <NavLink
                      key={lien.to}
                      to={lien.to}
                      end={lien.to === '/'}
                      onClick={() => setMenuOuvert(false)}
                      className={({ isActive }) => `
                        group flex items-center justify-between
                        px-4 py-3.5
                        rounded-xl
                        text-sm font-semibold
                        transition-all duration-200
                        ${
                          isActive
                            ? 'bg-primary text-primary-foreground shadow-sm'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                        }
                      `}
                    >
                      {({ isActive }) => (
                        <>
                          <span>{lien.label}</span>

                          <ChevronRight
                            className={`
                              w-4 h-4 transition-transform
                              ${
                                isActive
                                  ? 'translate-x-0'
                                  : 'group-hover:translate-x-1'
                              }
                            `}
                          />
                        </>
                      )}
                    </NavLink>
                  ))}

                  <Separator className="my-5" />

                  <Button
                    asChild
                    className="w-full h-12 rounded-xl"
                    onClick={() => setMenuOuvert(false)}
                  >
                    <Link
                      to="/login"
                      className="flex items-center justify-center gap-2"
                    >
                      Espace professionnel
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </Button>
                </nav>

                {/* Informations rapides */}
                <div className="mx-4 mt-2 p-4 rounded-2xl bg-muted/50 border">
                  <p className="text-xs font-semibold mb-3">
                    Besoin d'aide ?
                  </p>

                  <div className="space-y-3 text-sm text-muted-foreground">
                    <Link
                      to="/magasins"
                      onClick={() => setMenuOuvert(false)}
                      className="flex items-center gap-2 hover:text-primary transition-colors"
                    >
                      <MapPin className="w-4 h-4 text-primary" />
                      Trouver un magasin
                    </Link>

                    <Link
                      to="/contact"
                      onClick={() => setMenuOuvert(false)}
                      className="flex items-center gap-2 hover:text-primary transition-colors"
                    >
                      <Mail className="w-4 h-4 text-primary" />
                      Nous contacter
                    </Link>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* =========================================================
          CONTENU PRINCIPAL
      ========================================================= */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* =========================================================
          FOOTER
      ========================================================= */}
      <footer className="bg-primary text-primary-foreground mt-auto">

        {/* Zone principale */}
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-14 md:py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-14">

            {/* MARQUE */}
            <div className="lg:col-span-2">
              <Link
                to="/"
                className="inline-flex items-center gap-3 group"
              >
                <div
                  className="
                    h-12 w-12
                    rounded-xl
                    bg-white/10
                    border border-white/10
                    p-1.5
                    group-hover:bg-white/15
                    transition-colors
                  "
                >
                  <img
                    src="/images/logo.png"
                    alt="CMDS Sarl"
                    className="h-full w-full object-contain"
                  />
                </div>

                <div>
                  <span className="block font-extrabold text-xl">
                    CMDS Sarl
                  </span>
                  <span className="text-xs text-primary-foreground/60">
                    Honorez l'Afrique Dans la Grandeur
                  </span>
                </div>
              </Link>

              <p className="mt-5 max-w-md text-sm leading-7 text-primary-foreground/70">
                Vente en gros et au détail de poisson, poulet et produits
                surgelés. CMDS Sarl vous accompagne avec une offre de qualité
                et un réseau de magasins de proximité.
              </p>

              {/* Réseaux sociaux */}
              <div className="flex items-center gap-3 mt-6">
                <a
                  href="#"
                  aria-label="Facebook"
                  className="
                    flex items-center justify-center
                    h-10 w-10
                    rounded-xl
                    bg-white/10
                    border border-white/10
                    hover:bg-white/20
                    hover:-translate-y-0.5
                    transition-all duration-200
                  "
                >
                  <FacebookIcon className="w-4 h-4" />
                </a>

                <a
                  href="#"
                  aria-label="Instagram"
                  className="
                    flex items-center justify-center
                    h-10 w-10
                    rounded-xl
                    bg-white/10
                    border border-white/10
                    hover:bg-white/20
                    hover:-translate-y-0.5
                    transition-all duration-200
                  "
                >
                  <InstagramIcon className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* NAVIGATION */}
            <div>
              <h4 className="font-bold text-sm mb-5">
                Navigation
              </h4>

              <ul className="space-y-3">
                {LIENS_NAV.map((lien) => (
                  <li key={lien.to}>
                    <Link
                      to={lien.to}
                      className="
                        group inline-flex items-center gap-1
                        text-sm
                        text-primary-foreground/65
                        hover:text-primary-foreground
                        transition-colors
                      "
                    >
                      <ChevronRight
                        className="
                          w-3.5 h-3.5
                          opacity-0
                          -translate-x-2
                          group-hover:opacity-100
                          group-hover:translate-x-0
                          transition-all duration-200
                        "
                      />
                      {lien.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* CONTACT */}
            <div>
              <h4 className="font-bold text-sm mb-5">
                Nous contacter
              </h4>

              <ul className="space-y-4 text-sm">

                <li>
                  <Link
                    to="/magasins"
                    className="
                      flex items-start gap-3
                      text-primary-foreground/70
                      hover:text-primary-foreground
                      transition-colors
                    "
                  >
                    <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>
                      Trouver un magasin
                      <span className="block text-xs text-primary-foreground/50 mt-1">
                        Nos différents points de vente
                      </span>
                    </span>
                  </Link>
                </li>

                <li>
                  <Link
                    to="/contact"
                    className="
                      flex items-start gap-3
                      text-primary-foreground/70
                      hover:text-primary-foreground
                      transition-colors
                    "
                  >
                    <Mail className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>
                      Nous écrire
                      <span className="block text-xs text-primary-foreground/50 mt-1">
                        Notre équipe vous répond
                      </span>
                    </span>
                  </Link>
                </li>

                <li>
                  <a
                    href="tel:"
                    className="
                      flex items-start gap-3
                      text-primary-foreground/70
                      hover:text-primary-foreground
                      transition-colors
                    "
                  >
                    <Phone className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>
                      Téléphone
                      <span className="block text-xs text-primary-foreground/50 mt-1">
                        Contactez-nous directement
                      </span>
                    </span>
                  </a>
                </li>

              </ul>
            </div>
          </div>
        </div>

        {/* Ligne inférieure */}
        <div className="border-t border-primary-foreground/10">
          <div
            className="
              max-w-7xl mx-auto
              px-6 lg:px-8
              py-5
              flex flex-col sm:flex-row
              items-center justify-between
              gap-3
              text-xs
              text-primary-foreground/50
            "
          >
            <p className="text-center sm:text-left">
              © {new Date().getFullYear()} CMDS Sarl.
              Tous droits réservés.
            </p>

            <div className="flex items-center gap-4">
              <Link
                to="/contact"
                className="hover:text-primary-foreground transition-colors"
              >
                Contact
              </Link>

              <span className="w-1 h-1 rounded-full bg-primary-foreground/30" />

              <Link
                to="/produits"
                className="hover:text-primary-foreground transition-colors"
              >
                Produits
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}