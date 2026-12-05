<?php

declare(strict_types=1);

namespace App\Security;

use App\Entity\User;
use App\Service\LoginVerificationService;
use Lexik\Bundle\JWTAuthenticationBundle\Services\JWTTokenManagerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Security\Core\Authentication\Token\TokenInterface;
use Symfony\Component\Security\Http\Authentication\AuthenticationSuccessHandlerInterface;

final class LoginSuccessHandler implements AuthenticationSuccessHandlerInterface
{
    public function __construct(
        private readonly LoginVerificationService $verificationService,
        private readonly JWTTokenManagerInterface $jwtManager,
    ) {
    }

    public function onAuthenticationSuccess(
        Request $request,
        TokenInterface $token
    ): ?Response {
        $user = $token->getUser();

        if (!$user instanceof User) {
            return new JsonResponse(
                ['message' => 'Utilisateur non reconnu.'],
                Response::HTTP_UNAUTHORIZED
            );
        }

        // Une vérification par email est-elle nécessaire ?
        if ($this->verificationService->doitVerifierParEmail($user)) {
            $challengeToken = $this->verificationService->demarrer($user);

            return new JsonResponse([
                'verificationRequired' => true,
                'challengeToken' => $challengeToken,
                'message' => 'Un code de vérification a été envoyé à votre adresse email.',
            ], Response::HTTP_OK, [
                'Cache-Control' => 'no-store',
            ]);
        }

        // Aucun code nécessaire : enregistrer la connexion.
        $this->verificationService->enregistrerConnexionSansCode($user);

        // Délivrer le JWT habituel.
        return new JsonResponse([
            'token' => $this->jwtManager->create($user),
        ], Response::HTTP_OK, [
            'Cache-Control' => 'no-store',
        ]);
    }
}
