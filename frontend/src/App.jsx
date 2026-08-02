import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { ROLES } from './auth/roles';

// Layouts
import AppLayout from './components/layout/AppLayout'; 
import PublicLayout from './components/layout/PublicLayout';
import FullscreenLayout from './components/layout/FullscreenLayout';

import ProfilEditModal from './profil/components/ProfilEditModal';

// Pages Publiques (Vitrine)
import AccueilPage from './features/vitrine/pages/AccueilPage';
import MagasinsPublicPage from './features/vitrine/pages/MagasinsPublicPage';
import ProduitsPublicPage from './features/vitrine/pages/ProduitsPublicPage';
import ContactPage from './features/vitrine/pages/ContactPage';

// Pages Auth & Dashboard
import { LoginPage } from './features/auth/pages/LoginPage';
import DashboardPage from './features/dashboard/pages/DashboardPage';

// Pages Back-Office
import MagasinsPage from './features/magasins/pages/MagasinsPage';
import ProduitsPage from './features/produits/pages/ProduitsPage';
import StockPage from './features/stock/pages/StockPage';
import AchatsPage from './features/achats/pages/AchatsPage';
import TransfertsPage from './features/transferts/pages/TransfertsPage';
import LivraisonsAdminPage from './features/livraisons/pages/LivraisonsAdminPage';
import UtilisateursPage from './features/utilisateurs/pages/UtilisateursPage';

// Pages Spécifiques (Plein écran)
import CaissierPage from './features/ventes/pages/CaissierPage';
import VendeurPage from './features/ventes/pages/VendeurPage';
import ChauffeurPage from './features/livraisons/pages/ChauffeurPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          
          {/* --- ROUTES PUBLIQUES (Vitrine) --- */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<AccueilPage />} />
            <Route path="/magasins" element={<MagasinsPublicPage />} />
            <Route path="/produits" element={<ProduitsPublicPage />} />
            <Route path="/contact" element={<ContactPage />} />
          </Route>

          {/* --- AUTHENTIFICATION --- */}
          <Route path="/login" element={<LoginPage />} />

          {/* --- BACK-OFFICE AVEC SIDEBAR (AppLayout) --- */}
          {/* 1. Vérifie que l'user est connecté et a un rôle Back-Office */}
          <Route element={<ProtectedRoute roles={[ROLES.ADMIN, ROLES.GERANT, ROLES.COMPTABLE]} />}>
            <Route element={<AppLayout />}>
              
              {/* Tableau de bord */}
              <Route path="/app/dashboard" element={<DashboardPage />} />

              {/* Section Admin uniquement */}
              <Route element={<ProtectedRoute roles={[ROLES.ADMIN]} />}>
                <Route path="/app/magasins" element={<MagasinsPage />} />
                <Route path="/app/utilisateurs" element={<UtilisateursPage />} />
              </Route>

              {/* Section Gestion (Admin + Gérant) */}
              <Route element={<ProtectedRoute roles={[ROLES.ADMIN, ROLES.GERANT]} />}>
                <Route path="/app/produits" element={<ProduitsPage />} />
                <Route path="/app/stock" element={<StockPage />} />
                <Route path="/app/achats" element={<AchatsPage />} />
                <Route path="/app/transferts" element={<TransfertsPage />} />
                <Route path="/app/livraisons" element={<LivraisonsAdminPage />} />
              </Route>

            </Route>
          </Route>

          {/* --- INTERFACES SPECIFIQUES (Plein écran, sans sidebar) --- */}
          <Route element={<ProtectedRoute roles={[ROLES.CAISSIER, ROLES.VENDEUR, ROLES.CHAUFFEUR]} />}>
            <Route element={<FullscreenLayout />}>
              <Route element={<ProtectedRoute roles={[ROLES.CAISSIER]} />}>
                <Route path="/app/caisse" element={<CaissierPage />} />
              </Route>
              <Route element={<ProtectedRoute roles={[ROLES.VENDEUR]} />}>
                <Route path="/app/vendeur" element={<VendeurPage />} />
              </Route>
              <Route element={<ProtectedRoute roles={[ROLES.CHAUFFEUR]} />}>
                <Route path="/app/tournee" element={<ChauffeurPage />} />
              </Route>
            </Route>
          </Route>
          {/* FALLBACK */}
          <Route path="*" element={<Navigate to="/" replace />} />
          
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}