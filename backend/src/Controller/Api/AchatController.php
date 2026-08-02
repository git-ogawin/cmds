<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Entity\User;
use App\Service\AchatService;
use App\Repository\MagasinRepository;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[Route('/api/achats')]
class AchatController extends AbstractController
{
    public function __construct(
        private readonly AchatService $achatService,
        private readonly MagasinRepository $magasins,
    ) {
    }

    #[Route('', name: 'api_achats_create', methods: ['POST'])]
    public function create(Request $request, #[CurrentUser] User $user): JsonResponse
    {
        // Seuls l'Admin et le Gérant peuvent enregistrer un achat
        $this->denyAccessUnlessGranted('ROLE_GERANT');

        $payload = json_decode($request->getContent(), true) ?? [];

        $magasin = $this->magasins->find($payload['magasinId'] ?? '');
        if (!$magasin) {
            throw $this->createNotFoundException('Magasin introuvable.');
        }
        $this->denyAccessUnlessGranted('EDIT', $magasin);

        try {
            $achat = $this->achatService->creer(
                $magasin,
                $user,
                $payload['fournisseur'] ?? 'Inconnu',
                $payload['lignes'] ?? []
            );
        } catch (\DomainException $e) {
            return $this->json(['error' => true, 'message' => $e->getMessage()], 422);
        }

        return $this->json([
            'id' => (string) $achat->getId(),
            'fournisseur' => $achat->getFournisseur(),
            'montantTotal' => $achat->getMontantTotal(),
            'date' => $achat->getDate()->format(DATE_ATOM),
        ], 201);
    }
}
