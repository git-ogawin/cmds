<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Service\LoginVerificationService;
use Lexik\Bundle\JWTAuthenticationBundle\Services\JWTTokenManagerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

final class LoginVerificationController
{
    public function __construct(
        private readonly LoginVerificationService $verificationService,
        private readonly JWTTokenManagerInterface $jwtManager,
    ) {
    }

    /**
     * Vérifie le code email et délivre le JWT.
     */
    #[Route(
        '/api/login/verification',
        name: 'api_login_verification',
        methods: ['POST']
    )]
    public function verifier(Request $request): JsonResponse
    {
        try {
            $data = $this->lireDonnees($request);
        } catch (\JsonException) {
            return new JsonResponse([
                'message' => 'Corps de requête JSON invalide.',
            ], Response::HTTP_BAD_REQUEST);
        }

        $challengeToken = $data['challengeToken'] ?? null;
        $code = $data['code'] ?? null;

        if (
            !is_string($challengeToken) ||
            !preg_match('/^[a-f0-9]{64}$/D', $challengeToken) ||
            !is_string($code)
        ) {
            return new JsonResponse([
                'message' => 'Les informations de vérification sont invalides.',
            ], Response::HTTP_BAD_REQUEST);
        }

        try {
            $user = $this->verificationService->verifier(
                $challengeToken,
                $code
            );
        } catch (\DomainException $e) {
            return new JsonResponse([
                'message' => $e->getMessage(),
            ], Response::HTTP_BAD_REQUEST);
        }

        return new JsonResponse([
            'token' => $this->jwtManager->create($user),
        ], Response::HTTP_OK, [
            'Cache-Control' => 'no-store',
        ]);
    }

    /**
     * Demande le renvoi d'un nouveau code.
     */
    #[Route(
        '/api/login/verification/renvoyer',
        name: 'api_login_verification_resend',
        methods: ['POST']
    )]
    public function renvoyer(Request $request): JsonResponse
    {
        try {
            $data = $this->lireDonnees($request);
        } catch (\JsonException) {
            return new JsonResponse([
                'message' => 'Corps de requête JSON invalide.',
            ], Response::HTTP_BAD_REQUEST);
        }

        $challengeToken = $data['challengeToken'] ?? null;

        if (
            !is_string($challengeToken) ||
            !preg_match('/^[a-f0-9]{64}$/D', $challengeToken)
        ) {
            return new JsonResponse([
                'message' => 'Demande de vérification invalide.',
            ], Response::HTTP_BAD_REQUEST);
        }

        try {
            $this->verificationService->renvoyer($challengeToken);
        } catch (\DomainException $e) {
            return new JsonResponse([
                'message' => $e->getMessage(),
            ], Response::HTTP_BAD_REQUEST);
        } catch (\RuntimeException $e) {
            return new JsonResponse([
                'message' => $e->getMessage(),
            ], Response::HTTP_SERVICE_UNAVAILABLE);
        }

        return new JsonResponse([
            'success' => true,
            'message' => 'Un nouveau code a été envoyé.',
        ], Response::HTTP_OK, [
            'Cache-Control' => 'no-store',
        ]);
    }

    /**
     * Décode le corps JSON de la requête.
     */
    private function lireDonnees(Request $request): array
    {
        $data = json_decode(
            $request->getContent(),
            true,
            512,
            JSON_THROW_ON_ERROR
        );

        if (!is_array($data)) {
            throw new \JsonException('Corps JSON invalide.');
        }

        return $data;
    }
}
