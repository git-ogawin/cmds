<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Enum\TypeMagasin;
use App\Repository\MagasinRepository;
use App\Repository\ProduitRepository;
use App\Service\ContactMailer;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/public')]
class VitrineController extends AbstractController
{
    public function __construct(
        private readonly MagasinRepository $magasins,
        private readonly ProduitRepository $produits,
        private readonly ContactMailer $contactMailer,
    ) {
    }

    #[Route('/magasins', name: 'api_public_magasins', methods: ['GET'])]
    public function magasins(): JsonResponse
    {
        $magasins = $this->magasins->findBy(['actif' => true, 'type' => TypeMagasin::POINT_DE_VENTE]);

        return $this->json(array_map(fn ($m) => [
            'id' => (string) $m->getId(),
            'nom' => $m->getNom(),
            'adresse' => $m->getAdresse(),
            'telephone' => $m->getTelephone(),
        ], $magasins));
    }

    #[Route('/produits', name: 'api_public_produits', methods: ['GET'])]
    public function produits(Request $request): JsonResponse
    {
        $qb = $this->produits->createQueryBuilder('p')->orderBy('p.nom', 'ASC');
        if ($categorie = $request->query->get('categorie')) {
            $qb->andWhere('p.categorie = :categorie')->setParameter('categorie', $categorie);
        }

        return $this->json(array_map(fn ($p) => [
            'id' => (string) $p->getId(),
            'nom' => $p->getNom(),
            'categorie' => $p->getCategorie(),
            'prixVenteDetail' => $p->getPrixVenteDetail(),
            'prixVenteGros' => $p->getPrixVenteGros(),
            'uniteDetail' => $p->getUniteDetail(),
            'uniteGros' => $p->getUniteGros(),
        ], $qb->getQuery()->getResult()));
    }

    #[Route('/categories', name: 'api_public_categories', methods: ['GET'])]
    public function categories(): JsonResponse
    {
        return $this->json($this->produits->createQueryBuilder('p')
            ->select('DISTINCT p.categorie')->orderBy('p.categorie', 'ASC')
            ->getQuery()->getSingleColumnResult());
    }

    #[Route('/contact', name: 'api_public_contact', methods: ['POST'])]
    public function contact(Request $request): JsonResponse
    {
        $payload = json_decode($request->getContent(), true);
        if (!is_array($payload)) {
            return $this->json(['error' => true, 'message' => 'JSON invalide.'], 400);
        }

        $nom = trim((string) ($payload['nom'] ?? ''));
        $email = trim((string) ($payload['email'] ?? ''));
        $message = trim((string) ($payload['message'] ?? ''));
        $telephone = trim((string) ($payload['telephone'] ?? ''));

        if ($nom === '' || $email === '' || $message === '') {
            return $this->json(['error' => true, 'message' => 'Nom, email et message sont obligatoires.'], 422);
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return $this->json(['error' => true, 'message' => 'Adresse email invalide.'], 422);
        }
        if (mb_strlen($message) > 3000) {
            return $this->json(['error' => true, 'message' => 'Message trop long.'], 422);
        }

        $this->contactMailer->envoyer($nom, $email, $telephone, $message);

        return $this->json(['message' => 'Message envoyé, nous te répondrons rapidement.']);
    }
}
