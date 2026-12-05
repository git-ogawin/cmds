<?php

declare(strict_types=1);

namespace App\EventSubscriber;

use Psr\Log\LoggerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\KernelEvents;
use Symfony\Component\HttpKernel\KernelInterface;

/**
 * Convertit les exceptions des routes API en réponses JSON.
 */
#[AsEventListener(event: KernelEvents::EXCEPTION)]
final class ApiExceptionSubscriber
{
    public function __construct(
        private readonly LoggerInterface $logger,
        private readonly KernelInterface $kernel,
    ) {
    }

    public function __invoke(ExceptionEvent $event): void
    {
        $request = $event->getRequest();

        // Ne traiter que les routes API.
        if (!str_starts_with($request->getPathInfo(), '/api')) {
            return;
        }

        $exception = $event->getThrowable();

        $status = $exception instanceof HttpExceptionInterface
            ? $exception->getStatusCode()
            : 500;

        // Journaliser les erreurs serveur.
        if ($status >= 500) {
            $this->logger->error(
                $exception->getMessage(),
                ['exception' => $exception]
            );
        }

        // Ne pas exposer les détails techniques en production.
        $message = ($status >= 500 && !$this->kernel->isDebug())
            ? 'Une erreur interne est survenue.'
            : $exception->getMessage();

        $event->setResponse(new JsonResponse([
            'error' => true,
            'message' => $message,
        ], $status));
    }
}
