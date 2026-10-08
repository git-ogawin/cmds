<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Entity\User;
use App\Repository\UserRepository;
use App\Service\UserManagementService;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[Route('/api/users')]
class UtilisateurController extends AbstractController
{
    public function __construct(
        private readonly UserRepository $users,
        private readonly UserManagementService $userManagement,
    ) {
    }

    #[Route('', name: 'api_users_list', methods: ['GET'])]
    public function list(Request $request, #[CurrentUser] User $currentUser): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_GERANT'); // Admin et Gerant peuvent lister

        $qb = $this->users->createQueryBuilder('u')->orderBy('u.nom', 'ASC');

        if (!in_array('ROLE_ADMIN', $currentUser->getRoles(), true)) {
            $magasinId = $currentUser->getMagasin()?->getId();
            if (!$magasinId) {
                return $this->json([]);
            }
            $qb->andWhere('u.magasin = :magasinId')->setParameter('magasinId', (string) $magasinId);
        }

        $utilisateurs = $qb->getQuery()->getResult();

        if ($role = $request->query->get('role')) {
            if (!in_array($role, User::ASSIGNABLE_ROLES, true)) {
                return $this->json(['error' => true, 'message' => 'Rôle invalide.'], 400);
            }
            // roles stockes en JSON : filtrage fiable seulement en PHP
            $utilisateurs = array_values(array_filter($utilisateurs, fn (User $u) => in_array($role, $u->getRoles(), true)));
        }

        return $this->json(array_map(fn (User $u) => $this->toArray($u), $utilisateurs));
    }

    #[Route('', name: 'api_users_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_ADMIN');

        $payload = json_decode($request->getContent(), true);
        if (!is_array($payload)) {
            return $this->json(['error' => true, 'message' => 'JSON invalide.'], 400);
        }

        try {
            $user = $this->userManagement->creer($payload);
        } catch (\DomainException $e) {
            return $this->json(['error' => true, 'message' => $e->getMessage()], 422);
        }

        return $this->json($this->toArray($user), 201);
    }

    #[Route('/{id}', name: 'api_users_update', methods: ['PUT', 'PATCH'])]
    public function update(string $id, Request $request): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_ADMIN');

        $user = $this->findOrFail($id);
        $payload = json_decode($request->getContent(), true);
        if (!is_array($payload)) {
            return $this->json(['error' => true, 'message' => 'JSON invalide.'], 400);
        }

        try {
            $user = $this->userManagement->modifier($user, $payload);
        } catch (\DomainException $e) {
            return $this->json(['error' => true, 'message' => $e->getMessage()], 422);
        }

        return $this->json($this->toArray($user));
    }

    #[Route('/{id}/actif', name: 'api_users_toggle_actif', methods: ['PATCH'])]
    public function toggleActif(string $id, Request $request, #[CurrentUser] User $currentUser): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_ADMIN');

        $user = $this->findOrFail($id);
        if ($user->getId()->equals($currentUser->getId())) {
            return $this->json(['error' => true, 'message' => 'Impossible de désactiver son propre compte.'], 422);
        }

        $payload = json_decode($request->getContent(), true) ?? [];
        $this->userManagement->definirActif($user, (bool) ($payload['actif'] ?? false));

        return $this->json($this->toArray($user));
    }

    private function findOrFail(string $id): User
    {
        $user = $this->users->find($id);
        if (!$user) {
            throw $this->createNotFoundException('Utilisateur introuvable.');
        }
        return $user;
    }

    private function toArray(User $user): array
    {
        return [
            'id' => (string) $user->getId(),
            'nom' => $user->getNom(),
            'prenom' => $user->getPrenom(),
            'email' => $user->getEmail(),
            'telephone' => $user->getTelephone(),
            'roles' => $user->getRoles(),
            'actif' => $user->isActif(),
            'magasin' => $user->getMagasin() ? ['id' => (string) $user->getMagasin()->getId(), 'nom' => $user->getMagasin()->getNom()] : null,
        ];
    }
}
