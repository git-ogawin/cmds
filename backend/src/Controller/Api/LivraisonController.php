<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Entity\Livraison;
use App\Entity\Transfert;
use App\Entity\User;
use App\Enum\StatutLivraison;
use App\Repository\LivraisonRepository;
use App\Repository\TransfertRepository;
use App\Repository\UserRepository;
use App\Repository\VehiculeRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[Route('/api/livraisons')]
class LivraisonController extends AbstractController
{
    public function __construct(
        private readonly EntityManagerInterface $em,
        private readonly LivraisonRepository $livraisons,
        private readonly VehiculeRepository $vehicules,
        private readonly UserRepository $users,
        private readonly TransfertRepository $transferts,
    ) {
    }

    // Lister les livraisons (Admin voit tout, Chauffeur voit les siennes)
    #[Route('', name: 'api_livraisons_list', methods: ['GET'])]
    public function list(#[CurrentUser] User $user): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_CHAUFFEUR');

        if (in_array('ROLE_ADMIN', $user->getRoles(), true)) {
            $livraisons = $this->livraisons->findAll();
        } else {
            $livraisons = $this->livraisons->findBy(['chauffeur' => $user]);
        }

        $data = array_map(fn (Livraison $l) => $this->toArray($l), $livraisons);

        return $this->json($data);
    }

    // Planifier une livraison (Admin uniquement)
    #[Route('', name: 'api_livraisons_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_ADMIN');

        $payload = json_decode($request->getContent(), true) ?? [];

        $vehicule = $this->vehicules->find($payload['vehiculeId'] ?? '');
        $chauffeur = $this->users->find($payload['chauffeurId'] ?? '');

        if (!$vehicule || !$chauffeur) {
            return $this->json(['error' => true, 'message' => 'Véhicule ou chauffeur introuvable.'], 404);
        }

        $livraison = new Livraison();
        $livraison->setVehicule($vehicule);
        $livraison->setChauffeur($chauffeur);
        $livraison->setStatut(StatutLivraison::EN_PREPARATION);

        // On lie les transferts sélectionnés à cette livraison
        foreach ($payload['transfertIds'] ?? [] as $transfertId) {
            $transfert = $this->transferts->find($transfertId);
            if ($transfert) {
                $livraison->addTransfert($transfert);
            }
        }

        $this->em->persist($livraison);
        $this->em->flush();

        return $this->json($this->toArray($livraison), 201);
    }

    // Mettre à jour le statut (Chauffeur)
    #[Route('/{id}/statut', name: 'api_livraisons_update_statut', methods: ['PATCH'])]
    public function updateStatut(string $id, Request $request, #[CurrentUser] User $user): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_CHAUFFEUR');

        $livraison = $this->livraisons->find($id);
        if (!$livraison) {
            throw $this->createNotFoundException('Livraison introuvable.');
        }

        // Sécurité : un chauffeur ne peut modifier que SES livraisons
        if (!in_array('ROLE_ADMIN', $user->getRoles(), true) && $livraison->getChauffeur()->getId() !== $user->getId()) {
            throw $this->createAccessDeniedException('Vous ne pouvez pas modifier cette livraison.');
        }

        $payload = json_decode($request->getContent(), true) ?? [];
        $nouveauStatut = StatutLivraison::tryFrom($payload['statut'] ?? '');

        if (!$nouveauStatut) {
            return $this->json(['error' => true, 'message' => 'Statut invalide.'], 422);
        }

        $livraison->setStatut($nouveauStatut);

        if ($nouveauStatut === StatutLivraison::EN_ROUTE && $livraison->getDateDepart() === null) {
            $livraison->setDateDepart(new \DateTimeImmutable());
        }
        if ($nouveauStatut === StatutLivraison::LIVREE && $livraison->getDateArrivee() === null) {
            $livraison->setDateArrivee(new \DateTimeImmutable());
        }

        $this->em->flush();

        return $this->json($this->toArray($livraison));
    }

    private function toArray(Livraison $l): array
    {
        return [
            'id' => (string) $l->getId(),
            'vehicule' => $l->getVehicule()->getImmatriculation(),
            'chauffeur' => $l->getChauffeur()->getNom() . ' ' . $l->getChauffeur()->getPrenom(),
            'statut' => $l->getStatut()->value,
            'dateDepart' => $l->getDateDepart()?->format('d/m/Y H:i'),
            'dateArrivee' => $l->getDateArrivee()?->format('d/m/Y H:i'),
            'transferts' => array_map(fn (Transfert $t) => [
                'id' => (string) $t->getId(),
                'source' => $t->getMagasinSource()->getNom(),
                'destination' => $t->getMagasinDestination()->getNom(),
            ], $l->getTransferts()->toArray())
        ];
    }
}
