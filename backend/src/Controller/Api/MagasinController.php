<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Entity\Magasin;
use App\Entity\User;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use App\Enum\TypeMagasin;
use App\Repository\MagasinRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Validator\Validator\ValidatorInterface;

#[Route('/api/magasins')]
class MagasinController extends AbstractController
{
    public function __construct(
        private readonly EntityManagerInterface $em,
        private readonly MagasinRepository $magasins,
        private readonly ValidatorInterface $validator,
    ) {
    }

    #[Route('', name: 'api_magasins_list', methods: ['GET'])]
        public function list(#[CurrentUser] User $user): JsonResponse
        {
            $this->denyAccessUnlessGranted('ROLE_GERANT');
            // On récupère tous les magasins actifs.
            // Le gérant verra toutes les destinations possibles, mais l'Admin verra aussi ceux qui sont inactifs (archivés).
            $magasins = in_array('ROLE_ADMIN', $user->getRoles(), true)
                ? $this->magasins->findAll()
                : $this->magasins->findBy(['actif' => true]);

 $data = array_map(fn (Magasin $m) => $this->toArray($m), $magasins);
            return $this->json($data);
        }
   #[Route('/{id}', name: 'api_magasins_show', methods: ['GET'])]
    public function show(string $id): JsonResponse
    {
        $magasin = $this->findOrFail($id);
        $this->denyAccessUnlessGranted('VIEW', $magasin); // à adapter au nom exact de l'attribut dans ton Voter
        return $this->json($this->toArray($magasin));
    }

    #[Route('', name: 'api_magasins_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_ADMIN');

        $payload = json_decode($request->getContent(), true) ?? [];

        $magasin = new Magasin();
        $magasin->setNom($payload['nom'] ?? '');
        $magasin->setAdresse($payload['adresse'] ?? '');
        $type = TypeMagasin::tryFrom($payload['type'] ?? TypeMagasin::POINT_DE_VENTE->value);
        if ($type === null) {
            return $this->json(['error' => true, 'message' => 'Type de magasin invalide.'], 422);
        }
        $magasin->setType($type);
        $magasin->setResponsable($payload['responsable'] ?? null);

        $errors = $this->validator->validate($magasin);
        if (count($errors) > 0) {
            return $this->json(['error' => true, 'message' => (string) $errors], 422);
        }

        $this->em->persist($magasin);
        $this->em->flush();

        return $this->json($this->toArray($magasin), 201);
    }

    #[Route('/{id}', name: 'api_magasins_update', methods: ['PUT', 'PATCH'])]
    public function update(string $id, Request $request): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_ADMIN');

        $magasin = $this->findOrFail($id);
        $payload = json_decode($request->getContent(), true) ?? [];

        if (array_key_exists('nom', $payload)) {
            $magasin->setNom($payload['nom']);
        }
        if (array_key_exists('adresse', $payload)) {
            $magasin->setAdresse($payload['adresse']);
        }
        if (array_key_exists('telephone', $payload)) {
        $magasin->setTelephone($payload['telephone']);
          }
        if (array_key_exists('type', $payload)) {
            $magasin->setType(TypeMagasin::from($payload['type']));
        }
        if (array_key_exists('responsable', $payload)) {
            $magasin->setResponsable($payload['responsable']);
        }

        $this->em->flush();

        return $this->json($this->toArray($magasin));
    }

    #[Route('/{id}', name: 'api_magasins_archive', methods: ['DELETE'])]
    public function archive(string $id): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_ADMIN');

        // archivage plutot que suppression definitive (cahier des charges, 4.1)
        $magasin = $this->findOrFail($id);
        $magasin->setActif(false);
        $this->em->flush();

        return $this->json(['message' => 'Magasin archivé.']);
    }

    private function findOrFail(string $id): Magasin
    {
        $magasin = $this->magasins->find($id);
        if (!$magasin) {
            throw $this->createNotFoundException('Magasin introuvable.');
        }

        return $magasin;
    }

    private function toArray(Magasin $magasin): array
    {
        return [
            'id' => (string) $magasin->getId(),
            'nom' => $magasin->getNom(),
            'adresse' => $magasin->getAdresse(),
            'type' => $magasin->getType()->value,
            'responsable' => $magasin->getResponsable(),
            'actif' => $magasin->isActif(),
            'telephone' => $magasin->getTelephone(),
        ];
    }
}
