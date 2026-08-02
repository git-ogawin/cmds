# Cahier des charges fonctionnel
## Application de gestion — Entreprise de vente de produits congelés (poisson, poulet, saucisses…)

---

## 1. Objectif du projet

Cette application doit permettre à une entreprise de vente de **produits congelés en gros** (poisson, poulet, saucisses, et autres produits similaires) de piloter l'ensemble de son réseau : un **entrepôt central** (le "grand magasin"), plusieurs **points de vente**, et une **équipe de transport** assurant les livraisons entre sites. Les magasins peuvent être ajoutés ou retirés à tout moment.

Le chef d'entreprise doit avoir une vue à la fois **consolidée** (tout le réseau) et **détaillée** (magasin par magasin) sur les ventes, les stocks, le transport et toutes les informations utiles.

L'application comporte donc plusieurs parties : un **back-office de gestion** (réservé aux équipes), un **module logistique/transport**, et des **pages publiques** présentant l'entreprise aux visiteurs.

---

## 2. Les acteurs

| Rôle | Accès |
|---|---|
| **Chef d'entreprise / Administrateur** | Toutes les données, tous les magasins, création/suppression de magasins et d'utilisateurs |
| **Gérant de magasin** | Son magasin uniquement : stock, ventes, demandes de réassort |
| **Caissier(ère)** | Enregistre la commande du client, encaisse le paiement, imprime le reçu |
| **Vendeur (rayon / entrepôt)** | Réceptionne le reçu du client, prépare et remet le produit, valide la remise dans l'application |
| **Chauffeur / Livreur** | Voit les livraisons qui lui sont assignées, met à jour leur statut (en cours, livrée, incident) |
| **Comptable** *(optionnel)* | Rapports financiers uniquement |
| **Client** | Aucun accès à l'application — interagit uniquement avec le caissier puis le vendeur en magasin |

---

## 3. Structure du réseau

- **Entrepôt central ("grand magasin")** : reçoit les arrivages des fournisseurs en grande quantité (poisson, poulet, saucisses…), sert de source d'approvisionnement pour les autres magasins
- **Magasins de vente** (nombre variable, ajout/suppression libre à tout moment) : vendent au détail ou en demi-gros, réapprovisionnés depuis l'entrepôt central
- **Équipe de transport** : assure le déplacement physique des marchandises entre l'entrepôt central et les magasins (et entre magasins si besoin)
- Chaque magasin, y compris l'entrepôt central, possède : un nom, une adresse, un responsable, et son propre stock indépendant

---

## 4. Modules fonctionnels

### 4.1 Gestion des magasins
- Ajouter un nouveau magasin à tout moment (nom, adresse, type : entrepôt central ou point de vente, responsable assigné)
- Retirer/désactiver un magasin (archivage plutôt que suppression définitive, pour conserver l'historique)
- Liste de tous les magasins actifs avec indicateurs rapides (stock total, ventes du jour)

### 4.2 Gestion des produits (catalogue)
- Catégories de produits : poisson, poulet, saucisses, et autres produits congelés ajoutables librement
- Variétés par catégorie (ex : poisson frais/congelé/fumé, poulet entier/découpé, types de saucisses)
- Unité de mesure (kg, carton, pièce, sachet…)
- Prix d'achat, et deux prix de vente indicatifs par produit : **prix détail** et **prix gros** (utilisés comme suggestion de départ, le prix réel reste ajustable à chaque vente)
- Fiche produit : catégorie, fournisseur habituel, température de conservation requise

### 4.3 Gestion des stocks
- Stock en temps réel, par magasin et pour l'entrepôt central
- Mouvements de stock : entrées (livraison), sorties (vente, perte, transfert)
- Alertes de stock bas (seuil configurable par produit et par magasin)
- Suivi des dates de péremption/DLC par lot de produit

### 4.4 Gestion des ventes

**Circuit de vente en magasin** (caisse séparée de la remise du produit) :
1. Le client passe sa commande auprès du **caissier**
2. Le caissier enregistre la commande et encaisse le paiement
3. L'application imprime automatiquement un **reçu** détaillant les produits et quantités
4. Le client se présente avec ce reçu auprès du **vendeur** (au rayon ou à l'entrepôt du magasin)
5. Le vendeur remet le produit correspondant et valide la remise dans l'application (le reçu passe au statut "livré")

Ce circuit sépare la gestion de l'argent (caisse) de la remise physique du produit (vendeur), ce qui limite les erreurs et les risques de fraude.

**Autres fonctionnalités :**
- Deux types de vente : **détail** et **gros**, choisis par le caissier au début de la commande — le prix catalogue correspondant est proposé par défaut mais reste **modifiable ligne par ligne**, puisque le prix peut varier à chaque transaction (négociation, quantité, client habituel…)
- Historique des ventes par magasin (jour / semaine / mois), avec répartition gros vs détail
- Distinction ventes au détail vs ventes en gros (clients professionnels)
- Suivi des reçus en attente de retrait (commandes payées mais pas encore récupérées)
- Possibilité d'annuler/rembourser une commande avant la remise du produit

### 4.5 Approvisionnement / Achats
- Commandes fournisseurs enregistrées au niveau de l'entrepôt central (ou d'un magasin en direct)
- Réception de marchandise avec mise à jour automatique du stock
- Suivi des coûts d'achat pour calculer la marge par produit

### 4.6 Transferts de stock entre sites
- Transfert de stock : entrepôt central → magasin, ou magasin → magasin
- Traçabilité complète : expéditeur, destinataire, quantité, date, produit
- Chaque transfert déclenche une livraison à planifier par l'équipe de transport (voir module 4.7)

### 4.7 Équipe de transport / Logistique
- Planification des livraisons : véhicule, chauffeur, trajet (entrepôt ↔ magasin, ou magasin ↔ magasin)
- Chaque livraison est liée à un transfert de stock (module 4.6)
- Statut de la livraison : en préparation, en cours de route, livrée, incident
- Respect de la chaîne du froid pendant le transport (camions frigorifiques, alerte en cas de rupture signalée)
- Historique des trajets par véhicule et par chauffeur
- Gestion simple du parc de véhicules (immatriculation, capacité, disponibilité)

### 4.8 Tableau de bord du chef d'entreprise
- Vue consolidée : ventes totales du réseau, comparaison entre magasins
- Vue détaillée par magasin : ventes, stock, marge, pertes
- Suivi des livraisons en cours (retards, incidents)
- Filtres par période (jour, semaine, mois, période personnalisée)
- Classement des magasins les plus/moins performants
- Alertes centralisées (stock bas, retard de livraison, baisse anormale de ventes…)

### 4.9 Utilisateurs et permissions
- Création de comptes liés à un magasin précis, à un véhicule/chauffeur, ou accès global pour le chef d'entreprise
- Gestion fine des rôles et droits d'accès

### 4.10 Rapports et exports
- Export Excel/PDF des ventes, stocks, achats
- Rapport de marge par magasin et par produit
- Rapport de pertes (invendus, produits périmés, incidents de transport)
- Rapport des livraisons (délais moyens, incidents)

### 4.11 Alertes et notifications
- Stock bas sur un produit
- Produit proche de la limite de péremption
- Retard ou incident de livraison
- Baisse anormale des ventes dans un magasin donné

### 4.12 Pages publiques (vitrine de l'entreprise)
Partie de l'application accessible à tous, sans connexion, séparée du back-office de gestion :
- Page d'accueil : présentation de l'entreprise, activité, valeurs
- Liste des magasins avec adresses et horaires
- Présentation des catégories de produits proposés (sans données de stock ni chiffres de vente)
- Page contact (téléphone, adresse, formulaire ou lien WhatsApp)
- Aucune donnée sensible (stock, ventes, prix internes) n'est visible sur ces pages publiques

---

## 5. Spécificités des produits congelés

- **Chaîne du froid critique** : respect de la température de conservation à chaque étape — stockage ET transport
- Suivi des dates de péremption/DLC, alertes avant expiration
- Unités variées selon le produit (kg, cartons, pièces, sachets)
- Prix d'achat pouvant varier selon la saison ou le marché fournisseur
- Suivi des pertes liées à une rupture de la chaîne du froid ou à des produits périmés

---

## 6. Exemple de flux d'utilisation

1. Un fournisseur livre des produits congelés (poisson, poulet, saucisses…) à l'entrepôt central → réception enregistrée, stock central mis à jour
2. Une livraison est planifiée pour transférer du stock vers un magasin → un chauffeur est assigné, le trajet est suivi jusqu'à la livraison
3. À l'arrivée, le stock du magasin augmente et le stock central diminue
4. Un client passe commande et paie auprès du caissier → un reçu est imprimé, le stock est réservé
5. Le client remet le reçu au vendeur, qui lui donne le produit et valide la remise
6. Le soir, le chef d'entreprise consulte le tableau de bord : ventes du jour, stock restant, livraisons en cours, alertes à traiter

---

## 7. Feuille de route de développement (Symfony + React)

**Sur les identifiants :** chaque entité utilise un `id` de type **UUID** (bundle `symfony/uid` + type Doctrine `uuid`) plutôt qu'un entier auto-incrémenté. Avec MySQL, tu peux stocker en `CHAR(36)` pour rester simple, ou en `BINARY(16)` si tu veux de meilleures performances d'index plus tard.

**Sur les 3 semaines :** c'est un rythme intense pour couvrir tout le périmètre seul (ventes gros/détail, achats, transferts, transport, tableau de bord, rapports, site public, sécurité), mais voici un programme complet, jour par jour, taillé pour ça. Priorité au circuit vente/stock (le plus sensible), le reste s'enchaîne derrière.

### Semaine 1 — Fondations + Ventes (gros/détail)
| Jours | Tâches |
|---|---|
| J1 | Setup Symfony + React, base MySQL, config UUID, auth JWT, rôles (admin, gérant, caissier, vendeur, chauffeur) |
| J2-3 | Entités `Magasin`, `Produit` (prix détail + prix gros indicatifs), `Stock` — CRUD backend/frontend, ajout/retrait de magasin à la volée |
| J4 | Entité `Vente` + `LigneVente` : numéro de vente auto-généré, champ `type` (détail/gros), prix modifiable ligne par ligne |
| J5-6 | Interface caissier : choix du type de vente, ajout produits (prix pré-rempli selon détail/gros, éditable), calcul du total, encaissement, génération du reçu PDF avec numéro |
| J7 | Interface vendeur : recherche par numéro de reçu, remise du produit, décrément automatique du stock, gestion des annulations avant remise |

### Semaine 2 — Achats, transferts, transport
| Jours | Tâches |
|---|---|
| J8 | Entités `Achat`/`LigneAchat`, interface de réception fournisseur (entrepôt central), mise à jour du stock |
| J9 | Entité `Transfert`, interface de création de transfert entre magasins, mise à jour du stock source/destination |
| J10-11 | Entités `Vehicule` et `Livraison`, interface de planification (assignation chauffeur + véhicule), lien avec le transfert associé |
| J12 | Interface chauffeur (mobile-friendly) : changement de statut (préparation → en route → livrée / incident) |
| J13-14 | Gestion des utilisateurs (comptes liés à un magasin/véhicule) + début du tableau de bord (vue consolidée et par magasin) |

### Semaine 3 — Tableau de bord, rapports, site public, mise en ligne
| Jours | Tâches |
|---|---|
| J15 | Tableau de bord : ventes gros vs détail, marges, stock, livraisons en cours, filtres par période |
| J16 | Rapports/exports Excel/PDF (ventes par type, marges par magasin/produit, pertes, délais de livraison) |
| J17 | Système d'alertes (stock bas, péremption proche, retard de livraison, baisse de ventes) |
| J18-19 | Site public : accueil, présentation, liste des magasins, catégories de produits, contact — routes sans authentification |
| J20 | Tests du circuit critique (vente gros/détail → stock → livraison), validation stricte des montants/quantités, sauvegardes automatiques de la base |
| J21 | Déploiement (hébergement + nom de domaine), vérifications finales, marge de sécurité |

### Entités Doctrine (id UUID sur chacune)

- **`User`** — id (UUID), nom, email, mot de passe, rôle, magasin associé (nullable)
- **`Magasin`** — id (UUID), nom, adresse, type (central/point_de_vente), responsable, actif
- **`Produit`** — id (UUID), nom, catégorie, unité, prix d'achat, **prix vente détail**, **prix vente gros**, température de conservation
- **`Stock`** — id (UUID), produit, magasin, quantité
- **`Vente`** — id (UUID), **numéro** (ex : `V-20260720-0001`), magasin, caissier, **type** (détail/gros), statut (payée/livrée/annulée), date, montant total
- **`LigneVente`** — id (UUID), vente, produit, quantité, **type** (détail/gros — hérite de `Vente.type` par défaut, mais indépendant si besoin de mélanger dans une même commande), **prix unitaire appliqué** (éditable, indépendant du prix catalogue)
- **`MouvementStock`** — id (UUID), produit, magasin, type, quantité, date, référence
- **`Achat`** / **`LigneAchat`** — id (UUID), fournisseur, magasin, produits, coûts
- **`Transfert`** — id (UUID), magasin source, magasin destination, statut, date *(un "arrêt" d'une tournée : un magasin source vers un magasin destination)*
- **`LigneTransfert`** — id (UUID), transfert, produit, quantité *(les produits transportés pour cet arrêt)*
- **`Vehicule`** — id (UUID), immatriculation, capacité, disponibilité
- **`Livraison`** — id (UUID), transfert(s) associé(s), chauffeur, véhicule, statut, dates

### Relations entre entités (liaisons Doctrine)

- `User` **ManyToOne** → `Magasin` *(nullable : le chef d'entreprise n'est rattaché à aucun magasin en particulier)*
- `Magasin` **OneToMany** → `User` *(inverse)*
- `Stock` **ManyToOne** → `Produit`, `Stock` **ManyToOne** → `Magasin` *(contrainte d'unicité conseillée sur le couple produit + magasin)*
- `Vente` **ManyToOne** → `Magasin`
- `Vente` **ManyToOne** → `User` *(le caissier)*
- `Vente` **OneToMany** → `LigneVente` *(et inverse : `LigneVente` **ManyToOne** → `Vente`)*
- `LigneVente` **ManyToOne** → `Produit`
- `MouvementStock` **ManyToOne** → `Produit`, `MouvementStock` **ManyToOne** → `Magasin`
- `MouvementStock` → référence (vente/transfert/achat) : **pas une vraie relation Doctrine** — un champ `type` + un `id` de référence, car la source varie (pas de FK stricte possible sur une cible polymorphe)
- `Achat` **ManyToOne** → `Magasin`, `Achat` **OneToMany** → `LigneAchat` *(et inverse : `LigneAchat` **ManyToOne** → `Achat`, `LigneAchat` **ManyToOne** → `Produit`)*
- `Transfert` **ManyToOne** → `Magasin` (source) **et** **ManyToOne** → `Magasin` (destination) — **deux relations vers la même entité**, donc deux propriétés distinctes (`magasinSource`, `magasinDestination`)
- `Transfert` **OneToMany** → `LigneTransfert` *(et inverse : `LigneTransfert` **ManyToOne** → `Transfert`, `LigneTransfert` **ManyToOne** → `Produit`)*
- `Transfert` **ManyToOne** → `Livraison` *(nullable : un transfert peut ne pas encore être planifié)*
- `Livraison` **OneToMany** → `Transfert` — **c'est ce qui permet la tournée multi-destinations** : une seule `Livraison` (un seul camion, un seul chauffeur) peut regrouper plusieurs `Transfert` ayant tous le même magasin source (A) mais des magasins destination différents (D, H, …). Chaque `Transfert` garde son propre statut, donc le chauffeur peut valider chaque arrêt indépendamment au fil de la tournée
- `Livraison` **ManyToOne** → `Vehicule`
- `Livraison` **ManyToOne** → `User` *(le chauffeur)*

*Amélioration possible plus tard : sortir `catégorie` de `Produit` en entité à part (`Categorie` **ManyToOne** ← `Produit`) pour pouvoir en ajouter/retirer librement, comme pour les magasins.*

### Note sur le prix gros/détail
Le prix appliqué sur une `LigneVente` n'est **jamais figé** : le catalogue propose un prix détail et un prix gros à titre indicatif selon le `type` de la vente, mais le caissier peut le modifier librement à chaque ligne (négociation, quantité, client fidèle…). C'est le prix réellement saisi qui est enregistré et sert au calcul du total et de la marge — pas le prix catalogue.

### Note sur le numéro de vente
Le `numéro` est distinct de l'`id` UUID (clé technique interne) : c'est un champ court et lisible, affiché sur le reçu, que le vendeur utilise pour retrouver la commande. Il peut être généré par magasin (ex : `MAG1-0001`) ou globalement (ex : `V-000001`).
