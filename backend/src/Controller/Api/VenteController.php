<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Entity\User;
use App\Entity\Vente;
use App\Enum\StatutVente;
use App\Enum\TypeVente;
use App\Repository\MagasinRepository;
use App\Repository\VenteRepository;
use App\Service\VenteService;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[Route('/api/ventes')]
class VenteController extends AbstractController
{
    public function __construct(
        private readonly VenteService $venteService,
        private readonly VenteRepository $ventes,
        private readonly MagasinRepository $magasins,
    ) {
    }

       #[Route('', name: 'api_ventes_list', methods: ['GET'])]
    public function list(Request $request, #[CurrentUser] User $user): JsonResponse
    {
        if (!$this->isGranted('ROLE_CAISSIER') && !$this->isGranted('ROLE_VENDEUR')) {
            throw $this->createAccessDeniedException();
        }

        $qb = $this->ventes->createQueryBuilder('v')->orderBy('v.date', 'DESC');

        if (in_array('ROLE_ADMIN', $user->getRoles(), true)) {
            // Si l'admin filtre par magasin dans l'URL
            if ($magasinFilter = $request->query->get('magasinId')) {
                $qb->andWhere('v.magasin = :magasinId')->setParameter('magasinId', $magasinFilter);
            }
        } else {
            // ICI : On convertit l'UUID en string
            $magasinId = $user->getMagasin() ? (string) $user->getMagasin()->getId() : null;

            if (!$magasinId) {
                return $this->json([]);
            }
            $qb->andWhere('v.magasin = :magasinId')->setParameter('magasinId', $magasinId);
        }

        // Gestion du filtre par statut
        if ($statutStr = $request->query->get('statut')) {
            $statut = StatutVente::tryFrom($statutStr);
            if ($statut === null) {
                return $this->json(['error' => true, 'message' => 'Statut invalide.'], 400);
            }
            // ICI : On utilise ->value pour passer la chaîne de caractères à SQL
            $qb->andWhere('v.statut = :statut')->setParameter('statut', $statut->value);
        }

        return $this->json(array_map(fn (Vente $v) => $this->toArray($v), $qb->getQuery()->getResult()));
    }

    #[Route('', name: 'api_ventes_create', methods: ['POST'])]
    public function create(Request $request, #[CurrentUser] User $caissier): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_CAISSIER');
        $payload = json_decode($request->getContent(), true) ?? [];
        $magasin = $this->magasins->find($payload['magasinId'] ?? '');
        if (!$magasin) {
            throw $this->createNotFoundException('Magasin introuvable.');
        }
        $this->denyAccessUnlessGranted('EDIT', $magasin);

        try {
            $vente = $this->venteService->creer(
                $magasin,
                $caissier,
                TypeVente::tryFrom($payload['type'] ?? 'detail') ?? TypeVente::DETAIL,
                $payload['lignes'] ?? [],
                $payload['clientNom'] ?? null,
                $payload['clientPrenom'] ?? null,
                $payload['clientTelephone'] ?? null,
            );
        } catch (\DomainException $e) {
            return $this->json(['error' => true, 'message' => $e->getMessage()], 422);
        }

        return $this->json($this->toArray($vente), 201);
    }

    #[Route('/{id}', name: 'api_ventes_update', methods: ['PUT', 'PATCH'])]
    public function update(string $id, Request $request): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_CAISSIER');
        $vente = $this->findOrFail($id);
        $this->denyAccessUnlessGranted('EDIT', $vente->getMagasin());

        $payload = json_decode($request->getContent(), true);
        if (!is_array($payload)) {
            return $this->json(['error' => true, 'message' => 'JSON invalide.'], 400);
        }

        try {
            $vente = $this->venteService->modifier($vente, $payload['lignes'] ?? []);
        } catch (\DomainException $e) {
            return $this->json(['error' => true, 'message' => $e->getMessage()], 422);
        }

        return $this->json($this->toArray($vente));
    }

    #[Route('/numero/{numero}', name: 'api_ventes_show_by_numero', methods: ['GET'])]
    public function showByNumero(string $numero): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_VENDEUR');
        $vente = $this->ventes->findOneBy(['numero' => $numero]);
        if (!$vente) {
            throw $this->createNotFoundException('Aucune vente avec ce numéro.');
        }
        $this->denyAccessUnlessGranted('VIEW', $vente->getMagasin());
        return $this->json($this->toArray($vente));
    }

    #[Route('/{id}/livrer', name: 'api_ventes_livrer', methods: ['PATCH'])]
    public function livrer(string $id): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_VENDEUR');
        $vente = $this->findOrFail($id);
        $this->denyAccessUnlessGranted('EDIT', $vente->getMagasin());

        try {
            $this->venteService->marquerLivree($vente);
        } catch (\DomainException $e) {
            return $this->json(['error' => true, 'message' => $e->getMessage()], 422);
        }

        return $this->json($this->toArray($vente));
    }

    #[Route('/{id}/annuler', name: 'api_ventes_annuler', methods: ['PATCH'])]
    public function annuler(string $id): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_CAISSIER');
        $vente = $this->findOrFail($id);
        $this->denyAccessUnlessGranted('EDIT', $vente->getMagasin());

        try {
            $this->venteService->annuler($vente);
        } catch (\DomainException $e) {
            return $this->json(['error' => true, 'message' => $e->getMessage()], 422);
        }

        return $this->json($this->toArray($vente));
    }

    private function findOrFail(string $id): Vente
    {
        $vente = $this->ventes->find($id);
        if (!$vente) {
            throw $this->createNotFoundException('Vente introuvable.');
        }
        return $vente;
    }

    private function toArray(Vente $vente): array
    {
        return [
            'id' => (string) $vente->getId(),
            'numero' => $vente->getNumero(),
            'magasinId' => (string) $vente->getMagasin()->getId(),
            'caissier' => $vente->getCaissier()->getNom(),
            'type' => $vente->getType()->value,
            'statut' => $vente->getStatut()->value,
            'date' => $vente->getDate()->format(DATE_ATOM),
            'montantTotal' => $vente->getMontantTotal(),
            'clientNom' => $vente->getClientNom(),
            'clientPrenom' => $vente->getClientPrenom(),
            'clientTelephone' => $vente->getClientTelephone(),
            'lignes' => array_map(fn ($l) => [
                'id' => (string) $l->getId(),
                'produit' => [
                    'id' => (string) $l->getProduit()->getId(),
                    'nom' => $l->getProduit()->getNom(),
                    'categorie' => $l->getProduit()->getCategorie(),
                ],
                'quantite' => $l->getQuantite(),
                'type' => $l->getType()->value,
                'prixUnitaire' => $l->getPrixUnitaire(),
            ], $vente->getLignes()->toArray()),
        ];
    }
}
