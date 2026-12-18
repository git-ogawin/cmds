// ==========================================
// ENUMS & CONSTANTES DE L'APPLICATION
// ==========================================

import { Mail } from "lucide-react";

// Miroir de App\Enum\StatutVente
export const STATUT_VENTE = {
  COMMANDEE: 'commandee',
  PAYEE: 'payee',
  LIVREE: 'livree',
  ANNULEE: 'annulee',
};

// Miroir de App\Enum\TypeVente
export const TYPE_VENTE = {
  DETAIL: 'detail',
  GROS: 'gros',
};

// Miroir de App\Enum\TypeMagasin
export const TYPE_MAGASIN = {
  ENTREPOT_CENTRAL: 'entrepot_central',
  POINT_DE_VENTE: 'point_de_vente',
};

// Miroir de App\Enum\StatutLivraison
export const STATUT_LIVRAISON = {
  EN_PREPARATION: 'en_preparation',
  EN_ROUTE: 'en_route',
  LIVREE: 'livree',
  INCIDENT: 'incident',
  ANNULE: 'annule',
};

// Miroir de App\Enum\StatutTransfert
export const STATUT_TRANSFERT = {
  EN_PREPARATION: 'en_preparation',
  EN_COURS: 'en_cours',
  LIVRE: 'livre',
  ANNULE: 'annule',
};

// Miroir de App\Enum\TypeMouvementStock
export const TYPE_MOUVEMENT_STOCK = {
  ENTREE: 'entree',
  SORTIE: 'sortie',
  TRANSFERT: 'transfert',
  PERTE: 'perte',
};

// Liste des unités de mesure (pour les selects du frontend)
export const UNITES_MESURE = [
  { value: 'Kg', label: 'Kilogramme (kg)' },
  { value: 'Carton', label: 'Carton' },
  { value: 'Sac', label: 'Sac' },
  { value: 'Pièce', label: 'Pièce' },
  { value: 'Barquette', label: 'Barquette' },
  { value: 'Sachet', label: 'Sachet' },
];

// Informations de l'entreprise (pour les tickets PDF, factures, etc.)
export const COMPANY_INFO = {
  nom: "CMDS SARL",
  slogan: "Honorez l'Afrique Dans la Grandeur",
  adresse: "Okedaman, Bénin",
  ifu: "3202465734332",
  rccm: "RB/PKO/24B1040",
  contact: "Tél : 01 96 14 87 51 / 01 68 31 66 34",
  email: "no-reply@cmds.bj",
  contactEmail: "contact@cmds.bj",
  site: "www.cmds.bj",

  logo: "/images/logo.png",
};