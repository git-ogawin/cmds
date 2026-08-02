<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Repository\UserRepository;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/users')]
class UtilisateurController extends AbstractController
{
    public function __construct(private readonly UserRepository $users) {}

       #[Route('', name: 'api_users_list', methods: ['GET'])]
    public function list(Request $request): JsonResponse
    {
        // L'Admin et le Gérant peuvent lister le personnel
        $this->denyAccessUnlessGranted('ROLE_GERANT');

        $role = $request->query->get('role');

        // On récupère tous les utilisateurs
        $users = $this->users->findAll();

        // Si on demande un rôle spécifique (ex: ROLE_CHAUFFEUR), on filtre en PHP
        if ($role) {
            $users = array_filter($users, function ($u) use ($role) {
                return in_array($role, $u->getRoles(), true);
            });
        }

        $data = array_map(fn ($u) => [
            'id' => (string) $u->getId(),
            'nom' => $u->getNom(),
            'prenom' => $u->getPrenom(),
            'email' => $u->getEmail(),
            'roles' => $u->getRoles(),
            'magasin' => $u->getMagasin() ? $u->getMagasin()->getNom() : null,
        ], $users);

        // array_values réindexe le tableau (sinon JSON l'interprète comme un objet)
        return $this->json(array_values($data));
    }
}
