import { useEffect, useState } from 'react';
import { Outlet, NavLink, useLocation } from 'react-router-dom';

import {
  Sidebar,
  SidebarProvider,
  SidebarContent,
  SidebarHeader,
  SidebarFooter,
  SidebarTrigger,
} from '@/components/ui/sidebar';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import {
  LogOut,
  UserCircle,
  ChevronDown,
} from 'lucide-react';

import { useAuth } from '@/auth/useAuth';
import { estAutorise } from '@/auth/roles';
import { MENU_GROUPS } from '@/navigation/menu';
import { COMPANY_INFO } from '@/constants/enums';

import ProfilEditModal from '@/profil/components/ProfilEditModal';

const ROLE_LABELS = {
  ROLE_ADMIN: 'Admin',
  ROLE_GERANT: 'Gérant',
  ROLE_COMPTABLE: 'Comptable',
  ROLE_CAISSIER: 'Caissier',
  ROLE_VENDEUR: 'Vendeur',
  ROLE_CHAUFFEUR: 'Chauffeur',
};

function roleLabel(roles = []) {
  const key = Object.keys(ROLE_LABELS).find(
    (role) => roles.includes(role)
  );

  return ROLE_LABELS[key] ?? 'Utilisateur';
}

function initiales(user) {
  const prenom = user?.prenom?.trim()?.[0] ?? '';
  const nom = user?.nom?.trim()?.[0] ?? '';

  const value =
    `${prenom}${nom}`.toUpperCase();

  return value || '?';
}

export default function AppLayout() {
  const { user, logout } = useAuth();

  const location = useLocation();

  const [profilOpen, setProfilOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState({});

  const userRoles = user?.roles || [];

  // Filtrer les liens selon les droits de l'utilisateur.
  const visibleGroups = MENU_GROUPS
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          estAutorise(
            userRoles,
            item.roles,
            item.rolesExclus
          ) &&
          (!item.visible || item.visible(user))
      ),
    }))
    .filter((group) => group.items.length > 0);

  // Ouvrir automatiquement le groupe contenant la page active.
  useEffect(() => {
    const activeGroup = MENU_GROUPS.find((group) =>
      group.items.some(
        (item) =>
          location.pathname === item.url ||
          location.pathname.startsWith(`${item.url}/`)
      )
    );

    if (activeGroup) {
      setExpandedGroups((previous) => ({
        ...previous,
        [activeGroup.title]: true,
      }));
    }
  }, [location.pathname]);

  const toggleGroup = (title) => {
    setExpandedGroups((previous) => ({
      ...previous,
      [title]: !previous[title],
    }));
  };

  const groupeEstActif = (group) =>
    group.items.some(
      (item) =>
        location.pathname === item.url ||
        location.pathname.startsWith(`${item.url}/`)
    );

  // Génération commune des liens, qu'ils soient seuls ou groupés.
  const renderMenuItem = (item) => {
    const Icon = item.icon;

    return (
      <NavLink
        key={item.title}
        to={item.url}
        title={item.title}
        className={({ isActive }) =>
          [
            'flex items-center gap-3 rounded-xl px-3 py-2.5',
            'text-sm font-medium transition-all',
            'group-data-[collapsible=icon]:justify-center',
            'group-data-[collapsible=icon]:px-2',
            isActive
              ? 'bg-primary/10 text-primary shadow-sm'
              : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
          ].join(' ')
        }
      >
        <Icon className="h-4 w-4 shrink-0" />

        <span className="truncate group-data-[collapsible=icon]:hidden">
          {item.title}
        </span>
      </NavLink>
    );
  };

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">

        {/* ==================================================
            SIDEBAR
        ================================================== */}

        <Sidebar
          collapsible="icon"
          className="border-r"
        >

          <SidebarHeader className="border-b">

            <div className="flex h-16 items-center gap-3 px-3">

              {/* LOGO */}

              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">

                {COMPANY_INFO.logo ? (
                  <img
                    src={COMPANY_INFO.logo}
                    alt={COMPANY_INFO.nom}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <span className="text-sm font-bold text-primary">
                    {COMPANY_INFO.nom?.[0] ?? 'C'}
                  </span>
                )}

              </div>

              {/* ENTREPRISE */}

              <div className="min-w-0 group-data-[collapsible=icon]:hidden">

                <p className="truncate text-sm font-bold">
                  {COMPANY_INFO.nom}
                </p>

                {COMPANY_INFO.slogan && (
                  <p className="truncate text-xs text-muted-foreground">
                    {COMPANY_INFO.slogan}
                  </p>
                )}

              </div>

            </div>

          </SidebarHeader>

          {/* MENU */}

          <SidebarContent>

            <nav className="flex flex-1 flex-col gap-3 p-2">

              {visibleGroups.map((group) => {

                // Un seul lien accessible : pas de groupe artificiel.
                if (group.items.length === 1) {
                  return (
                    <div key={group.title}>
                      {renderMenuItem(group.items[0])}
                    </div>
                  );
                }

                // Plusieurs liens accessibles : groupe repliable.
                const ouvert =
                  expandedGroups[group.title] ??
                  groupeEstActif(group);

                return (
                  <section key={group.title} className="min-w-0">

                    <button
                      type="button"
                      onClick={() => toggleGroup(group.title)}
                      aria-expanded={ouvert}
                      className="
                        flex w-full items-center justify-between
                        rounded-lg px-3 py-2
                        text-xs font-semibold uppercase tracking-wider
                        text-muted-foreground
                        transition-colors hover:bg-accent hover:text-foreground
                        group-data-[collapsible=icon]:hidden
                      "
                    >
                      <span>{group.title}</span>

                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-200 ${
                          ouvert ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    <div
                      className={[
                        'mt-1 flex flex-col gap-1',
                        ouvert ? '' : 'hidden',
                        'group-data-[collapsible=icon]:!flex',
                      ].join(' ')}
                    >
                      {group.items.map(renderMenuItem)}
                    </div>

                  </section>
                );
              })}

            </nav>

          </SidebarContent>

          {/* FOOTER */}

          <SidebarFooter className="border-t">

            <div className="p-2">

              <button
                type="button"
                onClick={() =>
                  setProfilOpen(true)
                }
                className="
                  flex w-full items-center
                  gap-3 rounded-xl
                  p-2
                  text-left
                  transition-colors
                  hover:bg-accent
                  group-data-[collapsible=icon]:justify-center
                "
                title="Mon profil"
              >

                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 font-bold text-primary">
                  {initiales(user)}
                </div>

                <div className="min-w-0 group-data-[collapsible=icon]:hidden">

                  <p className="truncate text-sm font-semibold">
                    {user?.prenom} {user?.nom}
                  </p>

                  <p className="truncate text-xs text-muted-foreground">
                    {roleLabel(userRoles)}
                  </p>

                </div>

              </button>

            </div>

            {import.meta.env.DEV && (
              <div className="px-2 pb-2 group-data-[collapsible=icon]:hidden">

                <Badge
                  variant="outline"
                  className="w-full justify-center"
                >
                  Mode : {import.meta.env.MODE}
                </Badge>

              </div>
            )}

          </SidebarFooter>

        </Sidebar>

        {/* ==================================================
            CONTENU
        ================================================== */}

        <div className="flex min-w-0 flex-1 flex-col">

          {/* HEADER */}

          <header className="
            sticky top-0 z-30
            flex h-16 shrink-0
            items-center justify-between
            border-b bg-card
            px-3 sm:px-4 lg:px-6
          ">

            {/* GAUCHE */}

            <div className="flex min-w-0 items-center gap-2 sm:gap-4">

              <SidebarTrigger />

              {/* MOBILE */}

              <div className="flex min-w-0 items-center gap-2 md:hidden">

                <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">

                  {COMPANY_INFO.logo ? (
                    <img
                      src={COMPANY_INFO.logo}
                      alt={COMPANY_INFO.nom}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <span className="text-xs font-bold text-primary">
                      {COMPANY_INFO.nom?.[0] ?? 'C'}
                    </span>
                  )}

                </div>

                <span className="max-w-[140px] truncate text-sm font-semibold">
                  {COMPANY_INFO.nom}
                </span>

              </div>

              {/* DESKTOP */}

              <h1 className="hidden truncate text-lg font-semibold md:block">
                {COMPANY_INFO.nom}
              </h1>

            </div>

            {/* DROITE */}

            <div className="flex items-center gap-2 sm:gap-3">

              {/* MAGASIN */}

              {user?.magasin?.nom && (
                <Badge
                  variant="outline"
                  className="hidden max-w-[180px] truncate lg:flex"
                >
                  {user.magasin.nom}
                </Badge>
              )}

              {/* ROLE */}

              <Badge
                variant="secondary"
                className="hidden bg-primary/10 text-primary sm:flex"
              >
                {roleLabel(userRoles)}
              </Badge>

              {/* PROFIL */}

              <Button
                type="button"
                variant="ghost"
                onClick={() =>
                  setProfilOpen(true)
                }
                className="h-9 gap-2 rounded-xl px-2 sm:px-3"
                title="Mon profil"
              >

                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                  {initiales(user)}
                </div>

                <span className="hidden max-w-[120px] truncate text-sm font-medium lg:block">
                  {user?.prenom}
                </span>

                <UserCircle className="hidden h-4 w-4 text-muted-foreground md:block lg:hidden" />

              </Button>

              {/* DECONNEXION */}

              <Button
                type="button"
                variant="ghost"
                onClick={logout}
                className="
                  h-9 w-9
                  rounded-xl
                  text-muted-foreground
                  hover:bg-destructive/10
                  hover:text-destructive
                  sm:w-auto sm:px-3
                "
                title="Déconnexion"
              >

                <LogOut className="h-4 w-4" />

                <span className="hidden xl:inline">
                  Déconnexion
                </span>

              </Button>

            </div>

          </header>

          {/* MAIN */}

          <main className="min-w-0 flex-1 overflow-y-auto bg-background">

            <div className="w-full p-3 sm:p-4 lg:p-6">
              <Outlet />
            </div>

          </main>

        </div>
      </div>

      {/* PROFIL GLOBAL */}

      <ProfilEditModal
        open={profilOpen}
        onOpenChange={setProfilOpen}
      />

    </SidebarProvider>
  );
}