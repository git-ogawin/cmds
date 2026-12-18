
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const PAGE_TITLES = {
  // Pages publiques (vitrine)
  '/': 'Accueil',
  '/magasins': 'Nos magasins',
  '/produits': 'Nos produits',
  '/contact': 'Contact',

  // Authentification
  '/login': 'Connexion',
  '/mot-de-passe-oublie': 'Mot de passe oublié',

  // Back-office
  '/app/dashboard': 'Tableau de bord',
  '/app/magasins': 'Magasins',
  '/app/utilisateurs': 'Utilisateurs',
  '/app/produits': 'Catalogue',
  '/app/stock': 'Stocks',
  '/app/achats': 'Achats',
  '/app/transferts': 'Transferts',
  '/app/livraisons': 'Logistique',
  '/app/ventes/historique': 'Historique des ventes',
  '/app/annuaire': 'Annuaire du personnel',

  // Ventes et caisse
  '/app/caisse': 'Prise de commande',
  '/app/encaissement': 'Encaissement',
  '/app/vendeur': 'Validation des livraisons',

  // Rapports
  '/app/rapports/ventes': 'Rapport des ventes',
  '/app/rapports/pertes': 'Rapport des pertes',

  // Interfaces plein écran
  '/app/tournee': 'Ma tournée',
};

export default function PageTitle() {
  const { pathname } = useLocation();

  useEffect(() => {
    let title = PAGE_TITLES[pathname];

    // Route dynamique avec token
    if (pathname.startsWith('/nouveau-mot-de-passe/')) {
      title = 'Nouveau mot de passe';
    }

    document.title = title
      ? `${title} · CMDS`
      : 'CMDS';
  }, [pathname]);

  return null;
}
