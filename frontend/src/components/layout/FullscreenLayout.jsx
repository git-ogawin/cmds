import { useState } from 'react';
import { Outlet } from 'react-router-dom';

import { useAuth } from '@/auth/useAuth';

import {
  LogOut,
  UserCircle,
} from 'lucide-react';

import { COMPANY_INFO } from '@/constants/enums';

import { Button } from '@/components/ui/button';

import ProfilEditModal
  from '@/profil/components/ProfilEditModal';

function initiales(user) {
  const prenom =
    user?.prenom?.trim()?.[0] ?? '';

  const nom =
    user?.nom?.trim()?.[0] ?? '';

  return (
    `${prenom}${nom}`.toUpperCase()
    || '?'
  );
}

export default function FullscreenLayout() {
  const {
    user,
    logout,
  } = useAuth();

  const [
    profilOpen,
    setProfilOpen,
  ] = useState(false);

  return (
    <div className="
      flex min-h-screen
      flex-col
      bg-background
      text-foreground
    ">

      {/* HEADER */}

      <header className="
        sticky top-0 z-40
        flex h-14 shrink-0
        items-center justify-between
        border-b border-border
        bg-card px-3
        shadow-sm
        sm:px-4
        lg:px-6
      ">

        {/* LOGO */}

        <div className="
          flex min-w-0
          items-center gap-2
        ">

          <div className="
            flex h-8 w-8
            shrink-0
            items-center
            justify-center
            overflow-hidden
            rounded-lg
            bg-muted
          ">

            <img
              src={
                COMPANY_INFO.logo ||
                '/images/logo.png'
              }
              alt={COMPANY_INFO.nom}
              className="h-full w-full object-contain"
            />

          </div>

          <div className="min-w-0">

            <p className="
              truncate
              text-sm
              font-bold
            ">
              {COMPANY_INFO.nom}
            </p>

            <p className="
              hidden
              truncate
              text-[10px]
              text-muted-foreground
              sm:block
            ">
              {COMPANY_INFO.slogan}
            </p>

          </div>

        </div>

        {/* ACTIONS */}

        <div className="
          flex min-w-0
          items-center
          gap-1
          sm:gap-2
        ">

          {/* MAGASIN */}

          {user?.magasin?.nom && (
            <span className="
              hidden
              max-w-[180px]
              truncate
              text-sm
              text-muted-foreground
              lg:block
            ">
              {user.magasin.nom}
            </span>
          )}

          {/* PROFIL */}

          <Button
            type="button"
            variant="ghost"
            onClick={() =>
              setProfilOpen(true)
            }
            title="Modifier mon profil"
            className="
              h-9
              rounded-xl
              px-2
              sm:px-3
              gap-2
            "
          >

            <div className="
              flex h-7 w-7
              shrink-0
              items-center
              justify-center
              rounded-full
              bg-primary/10
              text-xs
              font-bold
              text-primary
            ">
              {initiales(user)}
            </div>

            <span className="
              hidden
              max-w-[120px]
              truncate
              text-sm
              font-medium
              sm:block
            ">
              {user?.prenom}
            </span>

            <UserCircle className="
              h-4 w-4
              text-muted-foreground
              sm:hidden
            " />

          </Button>

          {/* DECONNEXION */}

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={logout}
            className="
              h-9 w-9
              rounded-xl
              text-muted-foreground
              hover:bg-destructive/10
              hover:text-destructive
            "
            title="Déconnexion"
          >
            <LogOut className="h-4 w-4" />
          </Button>

        </div>

      </header>

      {/* CONTENU */}

      <main className="
        min-h-0
        flex-1
        overflow-y-auto
        bg-background
      ">
        <Outlet />
      </main>

      {/* PROFIL */}

      <ProfilEditModal
        open={profilOpen}
        onOpenChange={setProfilOpen}
      />

    </div>
  );
}