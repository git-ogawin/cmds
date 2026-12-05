
import {
  LayoutDashboard,
  Store,
  Package,
  Boxes,
  ShoppingCart,
  Truck,
  Users,
  ReceiptText,
  ClipboardList,
  PackageCheck,
  ChartArea,
  BanknoteArrowDown,
} from 'lucide-react';

import { ROLES } from '@/auth/roles';

const TYPE_MAGASIN_CENTRAL = 'entrepot_central';

export const MENU_GROUPS = [
  {
    title: 'Pilotage',
    items: [
      {
        title: 'Tableau de bord',
        url: '/app/dashboard',
        icon: LayoutDashboard,
        roles: [ROLES.ADMIN, ROLES.GERANT, ROLES.COMPTABLE],
      },
    ],
  },

  {
    title: 'Ventes & caisse',
    items: [
      {
        title: 'Prise de commande',
        url: '/app/caisse',
        icon: ClipboardList,
        roles: [ROLES.GERANT],
        rolesExclus: [ROLES.ADMIN],
      },
      {
        title: 'Encaissement',
        url: '/app/encaissement',
        icon: BanknoteArrowDown,
        roles: [ROLES.CAISSIER],
        rolesExclus: [ROLES.ADMIN, ROLES.GERANT],
      },
      {
        title: 'Historique des ventes',
        url: '/app/ventes/historique',
        icon: ChartArea,
        roles: [ROLES.ADMIN, ROLES.GERANT, ROLES.CAISSIER],
      },
      {
        title: 'Validation des livraisons',
        url: '/app/vendeur',
        icon: PackageCheck,
        roles: [ROLES.CAISSIER, ROLES.VENDEUR],
        rolesExclus: [ROLES.ADMIN, ROLES.GERANT],
      },
    ],
  },

  {
    title: 'Stocks & logistique',
    items: [
      {
        title: 'Catalogue',
        url: '/app/produits',
        icon: Package,
        roles: [ROLES.ADMIN, ROLES.GERANT],
      },
      {
        title: 'Stocks',
        url: '/app/stock',
        icon: Boxes,
        roles: [ROLES.ADMIN, ROLES.GERANT],
      },
      {
        title: 'Achats',
        url: '/app/achats',
        icon: ShoppingCart,
        roles: [ROLES.ADMIN, ROLES.GERANT],
        visible: (user) =>
          user.roles?.includes(ROLES.ADMIN) ||
          user.magasin?.type === TYPE_MAGASIN_CENTRAL,
      },
      {
        title: 'Transferts',
        url: '/app/transferts',
        icon: ReceiptText,
        roles: [ROLES.ADMIN, ROLES.GERANT],
      },
      {
        title: 'Logistique',
        url: '/app/livraisons',
        icon: Truck,
        roles: [ROLES.ADMIN, ROLES.GERANT],
      },
    ],
  },

  {
    title: 'Administration',
    items: [
      {
        title: 'Magasins',
        url: '/app/magasins',
        icon: Store,
        roles: [ROLES.ADMIN],
      },
      {
        title: 'Utilisateurs',
        url: '/app/utilisateurs',
        icon: Users,
        roles: [ROLES.ADMIN],
      },
    ],
  },

  {
    title: 'Personnel',
    items: [
      {
        title: 'Annuaire du personnel',
        url: '/app/annuaire',
        icon: Users,
        roles: [
          ROLES.ADMIN,
          ROLES.GERANT,
          ROLES.CAISSIER,
          ROLES.VENDEUR,
         
        ],
      },
    ],
  },
];
