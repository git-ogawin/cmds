<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Service\PasswordResetService;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Validator\Constraints as Assert;
use Symfony\Component\Validator\Validator\ValidatorInterface;

#[Route('/api/mot-de-passe')]
final class PasswordResetController extends AbstractController
{
    public function __construct(
        private readonly PasswordResetService $passwordReset,
        private readonly ValidatorInterface $validator,
    ) {
    }

    #[Route(
        '/oublie',
        name: 'api_password_forgot',
        methods: ['POST']
    )]
    public function demander(Request $request): JsonResponse
    {
        $payload = json_decode(
            $request->getContent(),
            true,
            512,
            JSON_THROW_ON_ERROR
        );

        if (!is_array($payload)) {
            return $this->json([
                'error' => true,
                'message' => 'Requête invalide.',
            ], 400);
        }

        $email = mb_strtolower(
            trim((string) ($payload['email'] ?? ''))
        );

        /*
         * On valide le format mais on garde une réponse générique.
         */
        $violations = $this->validator->validate(
            $email,
            [
                new Assert\NotBlank(),
                new Assert\Email(),
                new Assert\Length(max: 180),
            ]
        );

        if (count($violations) > 0) {
            return $this->json([
                'error' => true,
                'message' => 'Veuillez saisir une adresse e-mail valide.',
            ], 400);
        }

        /*
         * La méthode elle-même reste silencieuse si le compte
         * n'existe pas.
         */
        $this->passwordReset->demanderPourEmail($email);

        return $this->json([
            'success' => true,
            'message' => 'Si un compte existe pour cette adresse, un email a été envoyé.',
        ]);
    }

    #[Route(
        '/reinitialiser',
        name: 'api_password_reset',
        methods: ['POST']
    )]
    public function reinitialiser(Request $request): JsonResponse
    {
        try {
            $payload = json_decode(
                $request->getContent(),
                true,
                512,
                JSON_THROW_ON_ERROR
            );
        } catch (\JsonException) {
            return $this->json([
                'error' => true,
                'message' => 'JSON invalide.',
            ], 400);
        }

        if (!is_array($payload)) {
            return $this->json([
                'error' => true,
                'message' => 'Requête invalide.',
            ], 400);
        }

        $token = trim(
            (string) ($payload['token'] ?? '')
        );

        $motDePasse = (string) (
            $payload['motDePasse'] ?? ''
        );

        if ($token === '') {
            return $this->json([
                'error' => true,
                'message' => 'Lien invalide ou expiré.',
            ], 422);
        }

        if ($motDePasse === '') {
            return $this->json([
                'error' => true,
                'message' => 'Le mot de passe est obligatoire.',
            ], 422);
        }

        try {
            $this->passwordReset->reinitialiser(
                $token,
                $motDePasse
            );
        } catch (\DomainException $e) {
            return $this->json([
                'error' => true,
                'message' => $e->getMessage(),
            ], 422);
        }

        return $this->json([
            'success' => true,
            'message' => 'Mot de passe mis à jour.',
        ]);
    }
}
