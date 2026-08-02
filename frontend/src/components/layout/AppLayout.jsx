import { Outlet, NavLink } from 'react-router-dom';
import { Sidebar, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { Badge } from '@/components/ui/badge';
import { LogOut } from 'lucide-react';
import { useAuth } from '@/auth/useAuth';
import { hasAnyRole } from '@/auth/roles';
import { MENU } from '@/navigation/menu';
import { COMPANY_INFO } from '@/constants/enums';

const ROLE_LABELS = { 
  ROLE_ADMIN: 'Admin', 
  ROLE_GERANT: 'Gérant', 
  ROLE_COMPTABLE: 'Comptable',
  ROLE_CAISSIER: 'Caissier',
  ROLE_VENDEUR: 'Vendeur',
  ROLE_CHAUFFEUR: 'Chauffeur'
};

function roleLabel(roles = []) {
  const key = Object.keys(ROLE_LABELS).find((r) => roles.includes(r));
  return ROLE_LABELS[key] ?? 'Utilisateur';
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  
  // Sécurité si user est null le temps du chargement
  const userRoles = user?.roles || [];
  const visibleItems = MENU.filter((item) => hasAnyRole(userRoles, item.roles));

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background text-foreground">
        <Sidebar collapsible="icon" className="border-r border-border bg-card">
          <div className="p-4 border-b border-border flex items-center gap-2">
            <img src="/images/logo.png" alt={COMPANY_INFO.nom} className="h-8 w-auto" />
            <span className="font-bold text-lg">{COMPANY_INFO.nom}</span>
          </div>

          <nav className="flex-1 p-2 space-y-1">
            {visibleItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.title}
                  to={item.url}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.title}</span>
                </NavLink>
              );
            })}
          </nav>

          {import.meta.env.DEV && (
            <div className="p-4 border-t border-border">
              <Badge variant="outline" className="w-full justify-center py-1">Mode : {import.meta.env.MODE}</Badge>
            </div>
          )}
        </Sidebar>

        <div className="flex-1 flex flex-col">
          <header className="h-16 border-b border-border flex items-center justify-between px-6 bg-card">
            <div className="flex items-center gap-4">
              <SidebarTrigger />
              <h1 className="text-xl font-semibold hidden md:block">{COMPANY_INFO.nom}</h1>
            </div>
            <div className="flex items-center gap-4">
              {user?.magasin?.nom && <Badge variant="outline">{user.magasin.nom}</Badge>}
              <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
                {roleLabel(userRoles)}
              </Badge>
              <button onClick={logout} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground" title="Déconnexion">
                <LogOut className="w-4 h-4" />
                <span className="hidden md:inline">{user?.prenom}</span>
              </button>
              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground text-sm font-bold">
                {user?.prenom?.[0]?.toUpperCase() ?? '?'}
              </div>
            </div>
          </header>

          <main className="flex-1 p-6 overflow-y-auto bg-background">
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}