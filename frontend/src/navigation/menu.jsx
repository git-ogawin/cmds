import { LayoutDashboard, Store, Package, Boxes, ShoppingCart, Truck, Users, ReceiptText, ClipboardList } from 'lucide-react';
import { ROLES } from '@/auth/roles';

const TYPE_MAGASIN_CENTRAL = 'entrepot_central';

export const MENU = [
  { title: 'Dashboard',         url: '/app/dashboard',    icon: LayoutDashboard, roles: [ROLES.ADMIN, ROLES.GERANT, ROLES.COMPTABLE] },
  { title: 'Prise de Commande', url: '/app/caisse',       icon: ClipboardList,   roles: [ROLES.GERANT], rolesExclus: [ROLES.ADMIN] },
  { title: 'Magasins',          url: '/app/magasins',     icon: Store,           roles: [ROLES.ADMIN] },
  { title: 'Catalogue',         url: '/app/produits',     icon: Package,         roles: [ROLES.ADMIN, ROLES.GERANT] },
  { title: 'Stocks',            url: '/app/stock',        icon: Boxes,           roles: [ROLES.ADMIN, ROLES.GERANT] },
  {
    title: 'Achats',
    url: '/app/achats',
    icon: ShoppingCart,
    roles: [ROLES.ADMIN, ROLES.GERANT],
    visible: (user) => user.roles?.includes(ROLES.ADMIN) || user.magasin?.type === TYPE_MAGASIN_CENTRAL,
  },
  { title: 'Transferts',        url: '/app/transferts',   icon: ReceiptText,     roles: [ROLES.ADMIN, ROLES.GERANT] },
  { title: 'Logistique',        url: '/app/livraisons',   icon: Truck,           roles: [ROLES.ADMIN, ROLES.GERANT] },
  { title: 'Utilisateurs',      url: '/app/utilisateurs', icon: Users,           roles: [ROLES.ADMIN] },
];