<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Entity\Perte;
use App\Entity\User;
use App\Enum\CausePerte;
use App\Repository\MagasinRepository;
use App\Repository\PerteRepository;
use App\Repository\ProduitRepository;
use App\Service\PerteService;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[Route('/api/pertes')]
class PerteController extends AbstractController
{
    public function __construct(
        private readonly PerteService $perteService,
        private readonly PerteRepository $pertes,
        private readonly MagasinRepository $magasins,
        private readonly ProduitRepository $produits,
    ) {}

    #[Route('', name: 'api_pertes_create', methods: ['POST'])]
    public function create(Request $request, #[CurrentUser] User $user): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_GERANT');
        $payload = json_decode($request->getContent(), true);

        if (!is_array($payload)) {
            return $this->json(['error' => true, 'message' => 'Données invalides.'], 400);
        }

        $magasin = $this->magasins->find($payload['magasinId'] ?? '');
        if (!$magasin) throw $this->createNotFoundException('Magasin introuvable.');
        $this->denyAccessUnlessGranted('EDIT', $magasin);

        $produit = $this->produits->find($payload['produitId'] ?? '');
        if (!$produit) throw $this->createNotFoundException('Produit introuvable.');

        $cause = CausePerte::tryFrom((string) ($payload['cause'] ?? ''));
        if ($cause === null) {
            return $this->json(['error' => true, 'message' => 'Cause de perte invalide.'], 422);
        }

        try {
            $perte = $this->perteService->declarer(
                $magasin,
                $produit,
                (string) ($payload['quantite'] ?? ''),
                $cause,
                $payload['commentaire'] ?? null,
                $user
            );
        } catch (\DomainException $e) {
            return $this->json(['error' => true, 'message' => $e->getMessage()], 422);
        }

        return $this->json($this->toArray($perte), 201);
    }

    #[Route('', name: 'api_pertes_list', methods: ['GET'])]
    public function list(Request $request, #[CurrentUser] User $user): JsonResponse
    {
        if (!$this->isGranted('ROLE_GERANT') && !$this->isGranted('ROLE_COMPTABLE') && !$this->isGranted('ROLE_ADMIN')) {
            throw $this->createAccessDeniedException();
        }

        $qb = $this->pertes->createQueryBuilder('p')
            ->addSelect('m', 'prod', 'u')
            ->join('p.magasin', 'm')->join('p.produit', 'prod')->join('p.declarePar', 'u')
            ->orderBy('p.date', 'DESC');

        $isAdminOrComptable = $this->isGranted('ROLE_ADMIN') || $this->isGranted('ROLE_COMPTABLE');

        if ($isAdminOrComptable) {
            if ($magasinId = $request->query->get('magasinId')) {
                $qb->andWhere('p.magasin = :magasinId')->setParameter('magasinId', $magasinId, 'uuid');
            }
        } else {
            $magasinId = $user->getMagasin()?->getId();
            if (!$magasinId) return $this->json([]);
            $qb->andWhere('p.magasin = :magasinId')->setParameter('magasinId', $magasinId, 'uuid');
        }

        $qb->setMaxResults(min(max((int) $request->query->get('limit', 10), 1), 50));

        return $this->json(array_map(fn(Perte $p) => $this->toArray($p), $qb->getQuery()->getResult()));
    }

    private function toArray(Perte $perte): array
    {
        return [
            'id' => (string) $perte->getId(),
            'magasin' => ['id' => (string) $perte->getMagasin()->getId(), 'nom' => $perte->getMagasin()->getNom()],
            'produit' => ['id' => (string) $perte->getProduit()->getId(), 'nom' => $perte->getProduit()->getNom()],
            'quantite' => $perte->getQuantite(),
            'cause' => $perte->getCause()->value,
            'causeLabel' => $perte->getCause()->label(),
            'commentaire' => $perte->getCommentaire(),
            'declarePar' => trim($perte->getDeclarePar()->getPrenom() . ' ' . $perte->getDeclarePar()->getNom()),
            'date' => $perte->getDate()->format(DATE_ATOM),
        ];
    }
}
