<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Repository\MagasinRepository;
use App\Repository\StockRepository;
use App\Service\PrivilegeMagasinCentral;
use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/stock')]
class StockController extends AbstractController
{
    public function __construct(
        private readonly StockRepository $stocks,
        private readonly MagasinRepository $magasins,
        private readonly EntityManagerInterface $em,
        // constructeur : ajouter
        private readonly PrivilegeMagasinCentral $privileges,
    ) {
    }

    #[Route('/magasin/{magasinId}', name: 'api_stock_by_magasin', methods: ['GET'])]
   public function byMagasin(string $magasinId, #[CurrentUser] User $user): JsonResponse
{
    $this->denyAccessUnlessGranted('ROLE_GERANT');

    $magasin = $this->magasins->find($magasinId);
    if (!$magasin) {
        throw $this->createNotFoundException('Magasin introuvable.');
    }

    if (!$this->privileges->verifier($user)) {
        $this->denyAccessUnlessGranted('VIEW', $magasin);
    }
               $stocks = $this->stocks->createQueryBuilder('s')
            ->andWhere('s.magasin = :magasinId')->setParameter('magasinId', $magasinId, 'uuid')
            ->getQuery()->getResult();

               return $this->json(array_map(fn ($s) => [
            'id' => (string) $s->getId(),
            'magasin' => [
                'id' => (string) $s->getMagasin()->getId(),
                'nom' => $s->getMagasin()->getNom(),
            ],
            'produit' => [
                'id' => (string) $s->getProduit()->getId(),
                'nom' => $s->getProduit()->getNom(),
                'uniteGros' => $s->getProduit()->getUniteGros(),
                'uniteDetail' => $s->getProduit()->getUniteDetail(),
                'equivalence' => $s->getProduit()->getEquivalence(),
                'categorie' => $s->getProduit()->getCategorie(),
            ],
            'quantite' => $s->getQuantite(),
            'prixVenteDetail' => $s->getPrixVenteDetail() ?? $s->getProduit()->getPrixVenteDetail(),
            'prixVenteGros' => $s->getPrixVenteGros() ?? $s->getProduit()->getPrixVenteGros(),
        ], $stocks));
    }

    #[Route('/{id}/prix', name: 'api_stock_update_prix', methods: ['PUT', 'PATCH'])]
    public function updatePrix(string $id, Request $request): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_GERANT');

        $stock = $this->stocks->find($id);
        if (!$stock) {
            throw $this->createNotFoundException('Stock introuvable.');
        }

        $this->denyAccessUnlessGranted('EDIT', $stock->getMagasin());

        $payload = json_decode($request->getContent(), true);
        if (!is_array($payload)) {
            return $this->json(['error' => true, 'message' => 'JSON invalide.'], 400);
        }

        if (array_key_exists('prixVenteDetail', $payload)) {
            $prix = $this->nettoyerPrix($payload['prixVenteDetail']);
            if ($prix === false) {
                return $this->json(['error' => true, 'message' => 'prixVenteDetail invalide.'], 422);
            }
            $stock->setPrixVenteDetail($prix);
        }
        if (array_key_exists('prixVenteGros', $payload)) {
            $prix = $this->nettoyerPrix($payload['prixVenteGros']);
            if ($prix === false) {
                return $this->json(['error' => true, 'message' => 'prixVenteGros invalide.'], 422);
            }
            $stock->setPrixVenteGros($prix);
        }

        $this->em->flush();

        return $this->json(['message' => 'Prix du magasin mis à jour.']);
    }

    private function nettoyerPrix(mixed $value): string|false|null
    {
        if ($value === '' || $value === null) {
            return null;
        }
        if (!is_numeric($value) || (float) $value < 0) {
            return false;
        }
        return (string) $value;
    }
}
