<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Entity\Produit;
use App\Repository\ProduitRepository;
use App\Repository\StockRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Validator\Validator\ValidatorInterface;

#[Route('/api/produits')]
class ProduitController extends AbstractController
{
    public function __construct(
        private readonly EntityManagerInterface $em,
        private readonly ProduitRepository $produits,
        private readonly ValidatorInterface $validator,
        private readonly StockRepository $stocks,
    ) {
    }

        #[Route('', name: 'api_produits_list', methods: ['GET'])]
    public function list(Request $request): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_CAISSIER');

        $magasinId = $request->query->get('magasinId');
        $produits = $this->produits->findAll();

        $data = array_map(function (Produit $p) use ($magasinId) {
            $item = $this->toArray($p);

            if ($magasinId) {
                $stock = $this->stocks->findOneBy(['produit' => $p, 'magasin' => $magasinId]);
                $item['stockQuantite'] = $stock ? $stock->getQuantite() : '0';

                // --- LOGIQUE DES PRIX SPÉCIFIQUES ---
                if ($stock) {
                    // Si le magasin a un prix spécifique, on l'utilise. Sinon, on garde le prix du produit par défaut.
                    $item['prixVenteDetail'] = $stock->getPrixVenteDetail() ?? $p->getPrixVenteDetail();
                    $item['prixVenteGros'] = $stock->getPrixVenteGros() ?? $p->getPrixVenteGros();
                }
            }

            return $item;
        }, $produits);

        return $this->json($data);
    }
    #[Route('/{id}', name: 'api_produits_show', methods: ['GET'])]
    public function show(string $id): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_GERANT');

        return $this->json($this->toArray($this->findOrFail($id)));
    }

    #[Route('', name: 'api_produits_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_ADMIN');

        $produit = new Produit();
        $this->hydrate($produit, json_decode($request->getContent(), true) ?? []);

        $errors = $this->validator->validate($produit);
        if (count($errors) > 0) {
            return $this->json(['error' => true, 'message' => (string) $errors], 422);
        }

        $this->em->persist($produit);
        $this->em->flush();

        return $this->json($this->toArray($produit), 201);
    }

    #[Route('/{id}', name: 'api_produits_update', methods: ['PUT', 'PATCH'])]
    public function update(string $id, Request $request): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_ADMIN');

        $produit = $this->findOrFail($id);
        $this->hydrate($produit, json_decode($request->getContent(), true) ?? []);

        $errors = $this->validator->validate($produit);
        if (count($errors) > 0) {
            return $this->json(['error' => true, 'message' => (string) $errors], 422);
        }

        $this->em->flush();

        return $this->json($this->toArray($produit));
    }

    #[Route('/{id}', name: 'api_produits_delete', methods: ['DELETE'])]
    public function delete(string $id): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_ADMIN');

        $this->em->remove($this->findOrFail($id));
        $this->em->flush();

        return $this->json(['message' => 'Produit supprimé.']);
    }

    private function hydrate(Produit $produit, array $payload): void
    {
        if (array_key_exists('nom', $payload)) {
            $produit->setNom($payload['nom']);
        }
        if (array_key_exists('categorie', $payload)) {
            $produit->setCategorie($payload['categorie']);
        }

        // --- MISE À JOUR DES UNITÉS ET ÉQUIVALENCE ---
        if (array_key_exists('uniteGros', $payload)) {
            $produit->setUniteGros($payload['uniteGros']);
        }
        if (array_key_exists('uniteDetail', $payload)) {
            $produit->setUniteDetail($payload['uniteDetail']);
        }
        if (array_key_exists('equivalence', $payload)) {
            $produit->setEquivalence((int) $payload['equivalence']);
        }

        if (array_key_exists('prixAchat', $payload)) {
            $produit->setPrixAchat((string) $payload['prixAchat']);
        }
        if (array_key_exists('prixVenteDetail', $payload)) {
            $produit->setPrixVenteDetail((string) $payload['prixVenteDetail']);
        }
        if (array_key_exists('prixVenteGros', $payload)) {
            $produit->setPrixVenteGros((string) $payload['prixVenteGros']);
        }
        if (array_key_exists('temperatureConservation', $payload)) {
            $produit->setTemperatureConservation((string) $payload['temperatureConservation']);
        }
    }

    private function findOrFail(string $id): Produit
    {
        $produit = $this->produits->find($id);
        if (!$produit) {
            throw $this->createNotFoundException('Produit introuvable.');
        }

        return $produit;
    }

    private function toArray(Produit $produit): array
    {
        return [
            'id' => (string) $produit->getId(),
            'nom' => $produit->getNom(),
            'categorie' => $produit->getCategorie(),
            'uniteGros' => $produit->getUniteGros(),
            'uniteDetail' => $produit->getUniteDetail(),
            'equivalence' => $produit->getEquivalence(),
            'prixAchat' => $produit->getPrixAchat(),
            'prixVenteDetail' => $produit->getPrixVenteDetail(),
            'prixVenteGros' => $produit->getPrixVenteGros(),
            'temperatureConservation' => $produit->getTemperatureConservation(),
        ];
    }
}
