<?php

declare(strict_types=1);

namespace App\EventSubscriber;

use Psr\Log\LoggerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpKernel\Attribute\AsEventListener;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\KernelEvents;
use Symfony\Component\HttpKernel\KernelInterface;

/**
 * Convertit toute exception levee sous /api en reponse JSON.
 *
 * Sans ca, Symfony renvoie une page HTML par defaut pour les exceptions
 * non attrapees (404, 500...), ce qui casse un frontend React qui attend
 * du JSON partout. Voir cahier des charges, section 9, point 1.
 */
#[AsEventListener(event: KernelEvents::EXCEPTION)]
class ApiExceptionSubscriber
{
    public function __construct(
        private readonly LoggerInterface $logger,
        private readonly KernelInterface $kernel,
    ) {
    }

    public function onKernelException(ExceptionEvent $event): void
    {
        if (!str_starts_with($event->getRequest()->getPathInfo(), '/api')) {
            return;
        }
        $exception = $event->getThrowable();
        $status = $exception instanceof HttpExceptionInterface ? $exception->getStatusCode() : 500;
        $event->setResponse(new JsonResponse(['message' => $exception->getMessage()], $status));
    }
    public function __invoke(ExceptionEvent $event): void
    {
        $request = $event->getRequest();

        if (!str_starts_with($request->getPathInfo(), '/api')) {
            return;
        }

        $exception = $event->getThrowable();
        $status = $exception instanceof HttpExceptionInterface
            ? $exception->getStatusCode()
            : 500;

        if ($status >= 500) {
            $this->logger->error($exception->getMessage(), ['exception' => $exception]);
        }

        // en prod, ne jamais exposer le message technique brut d'une erreur 500
        $message = ($status >= 500 && !$this->kernel->isDebug())
            ? 'Une erreur interne est survenue.'
            : $exception->getMessage();

        $event->setResponse(new JsonResponse([
            'error' => true,
            'message' => $message,
        ], $status));
    }
}
