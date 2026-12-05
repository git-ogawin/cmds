<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Entity\Magasin;
use App\Entity\Perte;
use App\Entity\User;
use App\Entity\Vente;
use App\Enum\CausePerte;
use App\Enum\StatutVente;
use App\Enum\TypeVente;
use App\Repository\MagasinRepository;
use App\Repository\PerteRepository;
use App\Repository\StockRepository;
use App\Repository\VenteRepository;
use App\Service\VenteService;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[Route('/api/dashboard')]
class DashboardController extends AbstractController
{
    public function __construct(
        private readonly VenteRepository $ventes,
        private readonly StockRepository $stocks,
        private readonly MagasinRepository $magasins,
        private readonly PerteRepository $pertes,
        private readonly VenteService $venteService,
    ) {
    }

    #[Route('', name: 'api_dashboard', methods: ['GET'])]
    public function index(Request $request, #[CurrentUser] User $user): JsonResponse
    {
        if (!$this->isGranted('ROLE_ADMIN') && !$this->isGranted('ROLE_GERANT') && !$this->isGranted('ROLE_COMPTABLE')) {
            throw $this->createAccessDeniedException();
        }

        [$debut, $fin] = $this->resoudrePeriode($request);
        if ($debut === false || $fin === false) {
            return $this->json(['error' => true, 'message' => 'Format de date invalide.'], 400);
        }

        $estAdmin = $this->isGranted('ROLE_ADMIN');
        $estComptable = $this->isGranted('ROLE_COMPTABLE') && !$estAdmin;
        $vue = $estAdmin ? 'admin' : ($estComptable ? 'comptable' : 'gerant');

        if ($estAdmin || $estComptable) {
            $magasins = null;
        } else {
            $magasinUtilisateur = $user->getMagasin();
            $magasins = $magasinUtilisateur ? [$magasinUtilisateur] : [];
        }

        $statsVentes = $this->calculerStatsVentes($magasins, $debut, $fin);
        $statsPertes = $this->calculerStatsPertes($magasins, $debut, $fin);

        // On ne modifie pas kpis.marge (qui reste la marge commerciale brute)
        // On crée un indicateur spécifique pour la marge nette
        $margeApresPertes = bcsub($statsVentes['marge'], $statsPertes['montant'], 2);

        $data = [
            'vue' => $vue,
            'periode' => ['debut' => $debut->format('Y-m-d'), 'fin' => $fin->format('Y-m-d')],
            'kpis' => $statsVentes,
            'pertes' => $statsPertes,
            'margeApresPertes' => $margeApresPertes,
            'repartitionProduits' => $this->calculerRepartitionProduits($magasins, $debut, $fin),
        ];

        if ($vue === 'admin') {
            [$debutPrec, $finPrec] = $this->periodePrecedente($debut, $fin);
            $precedent = $this->calculerStatsVentes(null, $debutPrec, $finPrec);
            $data['comparaison'] = [
                'ca' => $this->pourcentageEvolution($precedent['total'], $data['kpis']['total']),
                'marge' => $this->pourcentageEvolution($precedent['marge'], $data['kpis']['marge']),
            ];
            $data['evolution'] = $this->calculerEvolution(null, $debut, $fin);
            $data['parMagasin'] = $this->ventilerParMagasin($debut, $fin);
            $data['alertes'] = ['ruptures' => $this->calculerAlertesRuptures(null), 'livraisonsEnRetard' => null];
            $data['dernieresVentes'] = $this->dernieresVentes(null);
        }

        if ($vue === 'comptable') {
            $data['parMagasin'] = $this->ventilerParMagasin($debut, $fin);
        }

        if ($vue === 'gerant') {
            $magasin = $user->getMagasin();
            if ($magasin) {
                $data['ventesDuJour'] = $this->compterVentesDuJour($magasin);
                $data['topProduits'] = $this->calculerTopProduits($magasin, $debut, $fin);
                $data['alertes'] = ['stockBas' => $this->calculerAlertesRuptures([$magasin]), 'dlc' => null];
            } else {
                $data['ventesDuJour'] = 0;
                $data['topProduits'] = [];
                $data['alertes'] = ['stockBas' => [], 'dlc' => null];
            }
        }

        return $this->json($data);
    }

    // --- NOUVELLE ROUTE POUR LES DÉTAILS DES PERTES ---
    #[Route('/pertes', name: 'api_dashboard_pertes', methods: ['GET'])]
    public function pertesDetaillees(Request $request, #[CurrentUser] User $user): JsonResponse
    {
        if (!$this->isGranted('ROLE_ADMIN') && !$this->isGranted('ROLE_GERANT') && !$this->isGranted('ROLE_COMPTABLE')) {
            throw $this->createAccessDeniedException();
        }

        [$debut, $fin] = $this->resoudrePeriode($request);
        if ($debut === false || $fin === false) {
            return $this->json(['error' => true, 'message' => 'Format de date invalide.'], 400);
        }

        $estAdmin = $this->isGranted('ROLE_ADMIN');
        $estComptable = $this->isGranted('ROLE_COMPTABLE');

        if ($estAdmin || $estComptable) {
            $magasins = null;
        } else {
            $magasinUtilisateur = $user->getMagasin();
            $magasins = $magasinUtilisateur ? [$magasinUtilisateur] : [];
        }

        $qb = $this->pertes->createQueryBuilder('p')
            ->andWhere('p.date >= :debut')->setParameter('debut', $debut)
            ->andWhere('p.date <= :fin')->setParameter('fin', $fin)
            ->orderBy('p.date', 'DESC');

        $this->ajouterFiltreMagasins($qb, $magasins, 'p');

        if ($magasinId = $request->query->get('magasinId')) {
            if (!$estAdmin && !$estComptable) {
                $magasinUtilisateur = $user->getMagasin();
                if (!$magasinUtilisateur || (string) $magasinUtilisateur->getId() !== (string) $magasinId) {
                    throw $this->createAccessDeniedException();
                }
            }
            $qb->andWhere('p.magasin = :magasinId')->setParameter('magasinId', $magasinId, 'uuid');
        }

        $pertes = $qb->getQuery()->getResult();

        return $this->json(array_map(static function (Perte $perte): array {
            $produit = $perte->getProduit();
            $quantite = $perte->getQuantite();
            $prixAchat = $produit->getPrixAchat();
            $montant = bcmul($quantite, $prixAchat, 2);

            return [
                'id' => (string) $perte->getId(),
                'date' => $perte->getDate()->format(DATE_ATOM),
                'magasin' => ['id' => (string) $perte->getMagasin()->getId(), 'nom' => $perte->getMagasin()->getNom()],
                'produit' => ['id' => (string) $produit->getId(), 'nom' => $produit->getNom(), 'categorie' => $produit->getCategorie(), 'unite' => $produit->getUniteGros(), 'prixAchat' => $prixAchat],
                'quantite' => $quantite,
                'montant' => $montant,
                'cause' => ['value' => $perte->getCause()->value, 'label' => self::libelleCausePerte($perte->getCause())],
                'commentaire' => $perte->getCommentaire(),
                'declarePar' => ['id' => (string) $perte->getDeclarePar()->getId(), 'nom' => $perte->getDeclarePar()->getNom()],
            ];
        }, $pertes));
    }

    private static function libelleCausePerte(CausePerte $cause): string
    {
        return match ($cause) {
            CausePerte::PERIME => 'Produit périmé',
            CausePerte::RUPTURE_CHAINE_FROID => 'Rupture de la chaîne du froid',
            CausePerte::INCIDENT_TRANSPORT => 'Incident de transport',
            CausePerte::DEFECTUEUX => 'Produit défectueux',
            CausePerte::AUTRE => 'Autre',
        };
    }

    private function resoudrePeriode(Request $request): array
    {
        try {
            $start = $request->query->get('startDate');
            $end = $request->query->get('endDate');
            $debut = $start ? new \DateTimeImmutable($start . ' 00:00:00') : new \DateTimeImmutable('first day of this month 00:00:00');
            $fin = $end ? new \DateTimeImmutable($end . ' 23:59:59') : new \DateTimeImmutable('today 23:59:59');
        } catch (\Exception) {
            return [false, false];
        }
        return $debut > $fin ? [false, false] : [$debut, $fin];
    }

    private function periodePrecedente(\DateTimeImmutable $debut, \DateTimeImmutable $fin): array
    {
        $dureeJours = $debut->diff($fin)->days + 1;
        $finPrecedente = $debut->modify('-1 day')->setTime(23, 59, 59);
        $debutPrecedente = $finPrecedente->modify(sprintf('-%d days', $dureeJours - 1))->setTime(0, 0, 0);
        return [$debutPrecedente, $finPrecedente];
    }

    private function pourcentageEvolution(string $ancien, string $nouveau): ?float
    {
        if (bccomp($ancien, '0', 2) === 0) return null;
        return (float) bcmul(bcdiv(bcsub($nouveau, $ancien, 4), $ancien, 4), '100', 2);
    }

    // --- CORRECTION DU FILTRE POUR ÉVITER LES CONFLITS DE PARAMÈTRES ---
    private function ajouterFiltreMagasins($qb, ?array $magasins, string $alias = 'v'): void
    {
        if ($magasins === null) return;
        if (empty($magasins)) { $qb->andWhere('1 = 0'); return; }

        $conditions = [];
        foreach ($magasins as $index => $magasin) {
            if (!$magasin instanceof Magasin) continue;
            // On ajoute l'alias dans le nom du paramètre pour garantir son unicité
            $parameter = 'magasin_' . $index . '_' . $alias;
            $conditions[] = sprintf('%s.magasin = :%s', $alias, $parameter);
            $qb->setParameter($parameter, $magasin->getId(), 'uuid');
        }
        if (empty($conditions)) { $qb->andWhere('1 = 0'); return; }
        $qb->andWhere($qb->expr()->orX(...array_map(static fn (string $condition) => $condition, $conditions)));
    }

    private function calculerStatsVentes(?array $magasins, \DateTimeImmutable $debut, \DateTimeImmutable $fin): array
    {
        if ($magasins !== null && empty($magasins)) {
            return ['detail' => ['montant' => '0.00', 'nombre' => 0], 'gros' => ['montant' => '0.00', 'nombre' => 0], 'total' => '0.00', 'marge' => '0.00'];
        }
        $qb = $this->ventes->createQueryBuilder('v')
            ->andWhere('v.date >= :debut')->setParameter('debut', $debut)
            ->andWhere('v.date <= :fin')->setParameter('fin', $fin)
            ->andWhere('v.statut = :livree')->setParameter('livree', StatutVente::LIVREE);
        $this->ajouterFiltreMagasins($qb, $magasins);

        $ventes = $qb->getQuery()->getResult();
        $totalDetail = '0.00'; $totalGros = '0.00'; $nbDetail = 0; $nbGros = 0; $margeTotale = '0.00';

        foreach ($ventes as $vente) {
            if ($vente->getType() === TypeVente::DETAIL) { $totalDetail = bcadd($totalDetail, $vente->getMontantTotal(), 2); $nbDetail++; }
            else { $totalGros = bcadd($totalGros, $vente->getMontantTotal(), 2); $nbGros++; }

            foreach ($vente->getLignes() as $ligne) {
                $produit = $ligne->getProduit();
                $quantiteGros = $this->venteService->convertirEnUniteGros($produit, $ligne->getQuantite(), $ligne->getType());
                $prixAchatHistorique = $ligne->getPrixAchatUnitaire();
                if ($prixAchatHistorique === null) {
                    $prixAchatHistorique = $produit->getPrixAchat();
                }
                $cout = bcmul( $quantiteGros, $prixAchatHistorique,2);
                $recette = bcmul($ligne->getQuantite(), $ligne->getPrixUnitaire(), 2);
                $margeTotale = bcadd($margeTotale, bcsub($recette, $cout, 2), 2);
            }
        }
        return [
            'detail' => ['montant' => $totalDetail, 'nombre' => $nbDetail],
            'gros' => ['montant' => $totalGros, 'nombre' => $nbGros],
            'total' => bcadd($totalDetail, $totalGros, 2),
            'marge' => $margeTotale,
        ];
    }

    // --- MÉTHODE PERTES MIS À JOUR AVEC 'MONTANT' AU LIEU DE 'VALEUR' ---
    private function calculerStatsPertes(?array $magasins, \DateTimeImmutable $debut, \DateTimeImmutable $fin): array
    {
        if ($magasins !== null && empty($magasins)) {
            return ['montant' => '0.00', 'nombre' => 0, 'quantite' => '0.000'];
        }
        $qb = $this->pertes->createQueryBuilder('p')
            ->andWhere('p.date >= :debut')->setParameter('debut', $debut)
            ->andWhere('p.date <= :fin')->setParameter('fin', $fin);
        $this->ajouterFiltreMagasins($qb, $magasins, 'p');

        $pertes = $qb->getQuery()->getResult();
        $montant = '0.00';
        $quantite = '0.000';

        foreach ($pertes as $perte) {
            $quantite = bcadd($quantite, $perte->getQuantite(), 3);
            $prixAchatHistorique = $perte->getPrixAchatUnitaire();
            if ($prixAchatHistorique === null) {
                $prixAchatHistorique = $perte->getProduit()->getPrixAchat();
                        }

            $valeur = bcmul( $perte->getQuantite(),$prixAchatHistorique,2);
            $montant = bcadd($montant, $valeur, 2);
        }

        return ['montant' => $montant, 'nombre' => count($pertes), 'quantite' => $quantite];
    }

    private function calculerEvolution(?array $magasins, \DateTimeImmutable $debut, \DateTimeImmutable $fin): array
    {
        $qb = $this->ventes->createQueryBuilder('v')
            ->andWhere('v.date >= :debut')->setParameter('debut', $debut)
            ->andWhere('v.date <= :fin')->setParameter('fin', $fin)
            ->andWhere('v.statut = :livree')->setParameter('livree', StatutVente::LIVREE);
        $this->ajouterFiltreMagasins($qb, $magasins);
        $ventes = $qb->getQuery()->getResult();

        $parJour = [];
        foreach ($ventes as $vente) {
            $jour = $vente->getDate()->format('Y-m-d');
            $parJour[$jour] = bcadd($parJour[$jour] ?? '0.00', $vente->getMontantTotal(), 2);
        }
        $resultat = [];
        $curseur = $debut->setTime(0, 0, 0);
        $finJour = $fin->setTime(0, 0, 0);
        while ($curseur <= $finJour) {
            $cle = $curseur->format('Y-m-d');
            $resultat[] = ['date' => $cle, 'ca' => $parJour[$cle] ?? '0.00'];
            $curseur = $curseur->modify('+1 day');
        }
        return $resultat;
    }

    private function calculerRepartitionProduits(?array $magasins, \DateTimeImmutable $debut, \DateTimeImmutable $fin, int $limite = 6): array
    {
        $qb = $this->ventes->createQueryBuilder('v')
            ->andWhere('v.date >= :debut')->setParameter('debut', $debut)
            ->andWhere('v.date <= :fin')->setParameter('fin', $fin)
            ->andWhere('v.statut = :livree')->setParameter('livree', StatutVente::LIVREE);
        $this->ajouterFiltreMagasins($qb, $magasins);
        $ventes = $qb->getQuery()->getResult();

        $parProduit = [];
        foreach ($ventes as $vente) {
            foreach ($vente->getLignes() as $ligne) {
                $produit = $ligne->getProduit();
                $id = (string) $produit->getId();
                if (!isset($parProduit[$id])) {
                    $parProduit[$id] = ['categorie' => $produit->getCategorie(), 'montant' => '0.00'];
                }
                $montantLigne = bcmul($ligne->getQuantite(), $ligne->getPrixUnitaire(), 2);
                $parProduit[$id]['montant'] = bcadd($parProduit[$id]['montant'], $montantLigne, 2);
            }
        }
        usort($parProduit, static fn (array $a, array $b) => bccomp($b['montant'], $a['montant'], 2));
        $parProduit = array_values($parProduit);
        $tete = array_slice($parProduit, 0, $limite);
        $reste = array_slice($parProduit, $limite);
        if (!empty($reste)) {
            $montantAutres = '0.00';
            foreach ($reste as $produit) $montantAutres = bcadd($montantAutres, $produit['montant'], 2);
            $tete[] = ['categorie' => 'Autres', 'montant' => $montantAutres];
        }
        return $tete;
    }

    private function calculerTopProduits(Magasin $magasin, \DateTimeImmutable $debut, \DateTimeImmutable $fin, int $limite = 5): array
    {
        $qb = $this->ventes->createQueryBuilder('v')
            ->andWhere('v.magasin = :magasin')->setParameter('magasin', $magasin->getId(), 'uuid')
            ->andWhere('v.date >= :debut')->setParameter('debut', $debut)
            ->andWhere('v.date <= :fin')->setParameter('fin', $fin)
            ->andWhere('v.statut = :livree')->setParameter('livree', StatutVente::LIVREE);
        $ventes = $qb->getQuery()->getResult();

        $parProduit = [];
        foreach ($ventes as $vente) {
            foreach ($vente->getLignes() as $ligne) {
                $produit = $ligne->getProduit();
                $id = (string) $produit->getId();
                if (!isset($parProduit[$id])) {
                    $parProduit[$id] = ['categorie' => $produit->getCategorie(), 'quantite' => '0', 'montant' => '0.00'];
                }
                $parProduit[$id]['quantite'] = bcadd($parProduit[$id]['quantite'], $ligne->getQuantite(), 3);
                $montantLigne = bcmul($ligne->getQuantite(), $ligne->getPrixUnitaire(), 2);
                $parProduit[$id]['montant'] = bcadd($parProduit[$id]['montant'], $montantLigne, 2);
            }
        }
        usort($parProduit, static fn (array $a, array $b) => bccomp($b['montant'], $a['montant'], 2));
        return array_slice(array_values($parProduit), 0, $limite);
    }

    private function compterVentesDuJour(Magasin $magasin): int
    {
        $debut = new \DateTimeImmutable('today 00:00:00');
        $fin = new \DateTimeImmutable('today 23:59:59');
        return (int) $this->ventes->createQueryBuilder('v')
            ->select('COUNT(v.id)')
            ->andWhere('v.magasin = :magasin')->setParameter('magasin', $magasin->getId(), 'uuid')
            ->andWhere('v.date >= :debut')->setParameter('debut', $debut)
            ->andWhere('v.date <= :fin')->setParameter('fin', $fin)
            ->andWhere('v.statut = :livree')->setParameter('livree', StatutVente::LIVREE)
            ->getQuery()->getSingleScalarResult();
    }

    private function calculerAlertesRuptures(?array $magasins): array
    {
        if ($magasins === null) $magasins = $this->magasins->findBy(['actif' => true]);
        if (empty($magasins)) return [];

        $qb = $this->stocks->createQueryBuilder('s')
            ->andWhere('s.quantite <= :seuil')->setParameter('seuil', 10);

        $conditions = [];
        foreach ($magasins as $index => $magasin) {
            if (!$magasin instanceof Magasin) continue;
            $parameter = 'stock_magasin_' . $index;
            $conditions[] = sprintf('s.magasin = :%s', $parameter);
            $qb->setParameter($parameter, $magasin->getId(), 'uuid');
        }
        if (empty($conditions)) return [];
        $qb->andWhere($qb->expr()->orX(...$conditions));

        $stocks = $qb->getQuery()->getResult();
        return array_map(static function ($stock) {
            $quantite = $stock->getQuantite();
            return [
                'magasin' => $stock->getMagasin()->getNom(),
                'produit' => $stock->getProduit()->getNom(),
                'quantite' => $quantite,
                'type' => ((float) $quantite <= 0) ? 'rupture' : 'stock_bas',
            ];
        }, $stocks);
    }

    private function dernieresVentes(?array $magasins, int $limite = 10): array
    {
        $qb = $this->ventes->createQueryBuilder('v')->orderBy('v.date', 'DESC')->setMaxResults($limite);
        $this->ajouterFiltreMagasins($qb, $magasins);
        $ventes = $qb->getQuery()->getResult();

        return array_map(static fn (Vente $vente) => [
            'numero' => $vente->getNumero(),
            'magasin' => $vente->getMagasin()->getNom(),
            'type' => $vente->getType()->value,
            'statut' => $vente->getStatut()->value,
            'montant' => $vente->getMontantTotal(),
        ], $ventes);
    }

    // --- VENTILER PAR MAGASIN MIS À JOUR POUR INCLURE LES PERTES ---
    private function ventilerParMagasin(\DateTimeImmutable $debut, \DateTimeImmutable $fin): array
    {
        $magasins = $this->magasins->findBy(['actif' => true]);
        return array_map(fn (Magasin $magasin) => [
            'magasin' => ['id' => (string) $magasin->getId(), 'nom' => $magasin->getNom()],
            'stats' => array_merge(
                $this->calculerStatsVentes([$magasin], $debut, $fin),
                ['pertes' => $this->calculerStatsPertes([$magasin], $debut, $fin)]
            ),
        ], $magasins);
    }

    #[Route('/ventes', name: 'api_dashboard_ventes', methods: ['GET'])]
    public function ventesDetaillees(Request $request): JsonResponse
    {
        if (!$this->isGranted('ROLE_ADMIN') && !$this->isGranted('ROLE_COMPTABLE')) {
            throw $this->createAccessDeniedException();
        }
        [$debut, $fin] = $this->resoudrePeriode($request);
        if ($debut === false || $fin === false) {
            return $this->json(['error' => true, 'message' => 'Format de date invalide.'], 400);
        }
        $qb = $this->ventes->createQueryBuilder('v')
            ->andWhere('v.date >= :debut')->setParameter('debut', $debut)
            ->andWhere('v.date <= :fin')->setParameter('fin', $fin)
            ->orderBy('v.date', 'DESC');

        if ($magasinId = $request->query->get('magasinId')) {
            $qb->andWhere('v.magasin = :magasinId')->setParameter('magasinId', $magasinId, 'uuid');
        }
        $ventes = $qb->getQuery()->getResult();

        return $this->json(array_map(static fn (Vente $vente) => [
            'id' => (string) $vente->getId(),
            'numero' => $vente->getNumero(),
            'magasin' => $vente->getMagasin()->getNom(),
            'type' => $vente->getType()->value,
            'statut' => $vente->getStatut()->value,
            'date' => $vente->getDate()->format(DATE_ATOM),
            'montantTotal' => $vente->getMontantTotal(),
        ], $ventes));
    }
}
