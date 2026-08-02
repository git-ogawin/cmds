<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Entity\Transfert;
use App\Entity\User;
use App\Repository\MagasinRepository;
use App\Service\TransfertService;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[Route('/api/transferts')]
class TransfertController extends AbstractController
{
    public function __construct(
        private readonly TransfertService $transfertService,
        private readonly MagasinRepository $magasins,
        private readonly EntityManagerInterface $em,
    ) {
    }

    #[Route('', name: 'api_transferts_list', methods: ['GET'])]
    public function list(Request $request, #[CurrentUser] User $user): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_GERANT');

        $qb = $this->em->getRepository(Transfert::class)->createQueryBuilder('t');
        $estAdmin = in_array('ROLE_ADMIN', $user->getRoles(), true);
        $magasinFilter = $request->query->get('magasinId');
        $direction = $request->query->get('direction'); // 'entrant' | 'sortant' | null

        $magasinReference = null;

        if ($estAdmin) {
            if ($magasinFilter) {
                $magasinReference = $this->magasins->find($magasinFilter);
                if (!$magasinReference) {
                    return $this->json(['error' => true, 'message' => 'Magasin introuvable.'], 404);
                }
            }
            // si l'admin n'a choisi aucun magasin, "direction" n'a pas de
            // reference et est ignore plus bas (magasinReference reste null)
        } else {
            // le gerant est force sur son propre magasin : tout filtre magasinId
            // envoye par le client est ignore
            $magasinReference = $user->getMagasin();
            if (!$magasinReference) {
                return $this->json([]);
            }
        }

        if ($magasinReference) {
            // IMPORTANT : on lie l'ENTITE Magasin, pas son id en chaine.
            // Comparer une association Doctrine (t.magasinSource) a une simple
            // chaine liee via setParameter() ne fonctionne pas de facon fiable —
            // c'etait la cause du filtre admin muet ET de l'historique du
            // gerant qui restait vide (meme bug, deux symptomes).
            if ($direction === 'entrant') {
                $qb->andWhere('t.magasinDestination = :magasin')->setParameter('magasin', $magasinReference);
            } elseif ($direction === 'sortant') {
                $qb->andWhere('t.magasinSource = :magasin')->setParameter('magasin', $magasinReference);
            } else {
                $qb->andWhere('t.magasinSource = :magasin OR t.magasinDestination = :magasin')
                   ->setParameter('magasin', $magasinReference);
            }
        }

        $startDateStr = $request->query->get('startDate');
        $endDateStr = $request->query->get('endDate');

        try {
            $start = $startDateStr ? new \DateTimeImmutable($startDateStr . ' 00:00:00') : null;
            $end = $endDateStr ? new \DateTimeImmutable($endDateStr . ' 23:59:59') : null;

            if ($start && $end && $start > $end) {
                return $this->json(['error' => true, 'message' => 'La date de début ne peut pas être postérieure à la date de fin.'], 400);
            }
            if ($start) {
                $qb->andWhere('t.date >= :start')->setParameter('start', $start);
            }
            if ($end) {
                $qb->andWhere('t.date <= :end')->setParameter('end', $end);
            }
        } catch (\Exception) {
            return $this->json(['error' => true, 'message' => 'Format de date invalide.'], 400);
        }

        $qb->orderBy('t.date', 'DESC');
        $transferts = $qb->getQuery()->getResult();

        $magasinIdUtilisateur = $user->getMagasin()?->getId();

        $data = array_map(function (Transfert $t) use ($estAdmin, $magasinIdUtilisateur) {
            $estSource = $estAdmin || ($magasinIdUtilisateur && $magasinIdUtilisateur->equals($t->getMagasinSource()->getId()));
            $estDestination = $estAdmin || ($magasinIdUtilisateur && $magasinIdUtilisateur->equals($t->getMagasinDestination()->getId()));
            $enAttente = in_array($t->getStatut()->value, ['en_preparation', 'en_route'], true);

            return [
                'id' => (string) $t->getId(),
                'date' => $t->getDate()->format('d/m/Y H:i'),
                'statut' => $t->getStatut()->value,
                'magasinSource' => $t->getMagasinSource()->getNom(),
                'magasinSourceId' => (string) $t->getMagasinSource()->getId(),
                'magasinDestination' => $t->getMagasinDestination()->getNom(),
                'magasinDestinationId' => (string) $t->getMagasinDestination()->getId(),
                'lignes' => array_map(fn ($l) => [
                    'produit' => $l->getProduit()->getNom(),
                    'quantite' => $l->getQuantite(),
                ], $t->getLignes()->toArray()),
                'peutConfirmer' => $estDestination && $enAttente,
                'peutAnnuler' => $estSource && $enAttente,
            ];
        }, $transferts);

        return $this->json($data);
    }

    #[Route('', name: 'api_transferts_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_GERANT');

        $payload = json_decode($request->getContent(), true) ?? [];

        $source = $this->magasins->find($payload['magasinSourceId'] ?? '');
        $destination = $this->magasins->find($payload['magasinDestinationId'] ?? '');

        if (!$source || !$destination) {
            throw $this->createNotFoundException('Magasin source ou destination introuvable.');
        }

        $this->denyAccessUnlessGranted('EDIT', $source);

        try {
            $transfert = $this->transfertService->creer($source, $destination, $payload['lignes'] ?? []);
        } catch (\DomainException $e) {
            return $this->json(['error' => true, 'message' => $e->getMessage()], 422);
        }

        return $this->json([
            'id' => (string) $transfert->getId(),
            'statut' => $transfert->getStatut()->value,
            'message' => 'Transfert créé — en attente de réception par le magasin destination.',
        ], 201);
    }

    #[Route('/{id}/confirmer', name: 'api_transferts_confirmer', methods: ['PATCH'])]
    public function confirmer(string $id): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_GERANT');

        $transfert = $this->findOrFail($id);
        $this->denyAccessUnlessGranted('EDIT', $transfert->getMagasinDestination());

        try {
            $this->transfertService->confirmerReception($transfert);
        } catch (\DomainException $e) {
            return $this->json(['error' => true, 'message' => $e->getMessage()], 422);
        }

        return $this->json(['message' => 'Réception confirmée, stock mis à jour.']);
    }

    #[Route('/{id}/annuler', name: 'api_transferts_annuler', methods: ['PATCH'])]
    public function annuler(string $id): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_GERANT');

        $transfert = $this->findOrFail($id);
        $this->denyAccessUnlessGranted('EDIT', $transfert->getMagasinSource());

        try {
            $this->transfertService->annuler($transfert);
        } catch (\DomainException $e) {
            return $this->json(['error' => true, 'message' => $e->getMessage()], 422);
        }

        return $this->json(['message' => 'Transfert annulé, stock restitué au magasin source.']);
    }

    private function findOrFail(string $id): Transfert
    {
        $transfert = $this->em->getRepository(Transfert::class)->find($id);
        if (!$transfert) {
            throw $this->createNotFoundException('Transfert introuvable.');
        }

        return $transfert;
    }
}
