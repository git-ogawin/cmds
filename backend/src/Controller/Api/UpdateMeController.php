<?php
// src/Controller/Api/UpdateMeController.php
declare(strict_types=1);

namespace App\Controller\Api;

use App\Dto\User\MeOutput;
use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Validator\Validator\ValidatorInterface;

class UpdateMeController extends AbstractController
{
    public function __construct(
        private readonly EntityManagerInterface $em,
        private readonly ValidatorInterface $validator,
    ) {
    }

    #[Route('/api/me', name: 'api_me_update', methods: ['PATCH'])]
    public function __invoke(Request $request, #[CurrentUser] User $user): JsonResponse
    {
        $payload = json_decode($request->getContent(), true);
        if (!is_array($payload)) {
            return $this->json(['error' => true, 'message' => 'JSON invalide.'], 400);
        }

        // volontairement : ni "roles" ni "magasin" ici, voir note plus bas
        if (array_key_exists('prenom', $payload)) {
            $user->setPrenom($payload['prenom']);
        }
        if (array_key_exists('nom', $payload)) {
            $user->setNom($payload['nom']);
        }
        if (array_key_exists('email', $payload)) {
            $user->setEmail($payload['email']);
        }
        if (array_key_exists('telephone', $payload)) {
            $user->settelephone($payload['telephone']);
        }

        $errors = $this->validator->validate($user);
        if (count($errors) > 0) {
            return $this->json(['error' => true, 'message' => (string) $errors], 422);
        }

        $this->em->flush();

        return $this->json(MeOutput::fromEntity($user));
    }
}
