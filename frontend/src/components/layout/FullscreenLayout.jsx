import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '@/auth/useAuth';
import { LogOut } from 'lucide-react';
import { COMPANY_INFO } from '@/constants/enums';
import  ProfilEditModal  from '@/profil/components/ProfilEditModal';
import { Button } from '@/components/ui/button';

export default function FullscreenLayout() {
  const { user, logout } = useAuth();
  const [profilOpen, setProfilOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="h-14 border-b border-border flex items-center justify-between px-4 bg-card shrink-0 shadow-sm">
        <div className="flex items-center gap-2">
          <img src="/images/logo.png" alt={COMPANY_INFO.nom} className="h-7 w-auto" />
          <span className="font-semibold hidden sm:inline">{COMPANY_INFO.nom}</span>
        </div>
        <div className="flex items-center gap-3 text-sm">
          {user?.magasin?.nom && <span className="text-muted-foreground hidden sm:inline">{user.magasin.nom}</span>}
          <Button variant="ghost" size="sm" onClick={() => setProfilOpen(true)} title="Modifier mon profil">
            {user?.prenom}
          </Button>
          <Button variant="ghost" size="icon" onClick={logout} className="text-muted-foreground hover:text-destructive" title="Déconnexion">
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </header>
      <main className="flex-1 overflow-y-auto bg-background">
        <Outlet />
      </main>
      <ProfilEditModal open={profilOpen} onOpenChange={setProfilOpen} />
    </div>
  );
}