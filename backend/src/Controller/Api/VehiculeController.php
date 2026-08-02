<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Repository\VehiculeRepository;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/vehicules')]
class VehiculeController extends AbstractController
{
    public function __construct(private readonly VehiculeRepository $vehicules) {}

    #[Route('', name: 'api_vehicules_list', methods: ['GET'])]
    public function list(): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_GERANT');

        $data = array_map(fn ($v) => [
            'id' => (string) $v->getId(),
            'immatriculation' => $v->getImmatriculation(),
            'capacite' => $v->getCapacite(),
            'disponible' => $v->isDisponible(),
        ], $this->vehicules->findAll());

        return $this->json($data);
    }
}
