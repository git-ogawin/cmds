<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Entity\User;
use App\Entity\UserAssignmentHistory;
use App\Enum\TypeMagasin;
use Doctrine\ORM\EntityManagerInterface;
use App\Repository\UserRepository;
use App\Service\UserManagementService;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[Route('/api/users')]
class UtilisateurController extends AbstractController
{
    public function __construct(
        private readonly UserRepository $users,
        private readonly UserManagementService $userManagement,
         private readonly EntityManagerInterface $em,
    ) {
    }

    #[Route('', name: 'api_users_list', methods: ['GET'])]
    public function list(Request $request, #[CurrentUser] User $currentUser): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_GERANT'); // Admin et Gerant peuvent lister

        $qb = $this->users->createQueryBuilder('u')->orderBy('u.nom', 'ASC');

        if (!in_array('ROLE_ADMIN', $currentUser->getRoles(), true)) {
            $magasinId = $currentUser->getMagasin()?->getId();
            if (!$magasinId) {
                return $this->json([]);
            }
            $qb->andWhere('u.magasin = :magasinId')->setParameter('magasinId', (string) $magasinId);
        }

        $utilisateurs = $qb->getQuery()->getResult();

        if ($role = $request->query->get('role')) {
            if (!in_array($role, User::ASSIGNABLE_ROLES, true)) {
                return $this->json(['error' => true, 'message' => 'Rôle invalide.'], 400);
            }
            // roles stockes en JSON : filtrage fiable seulement en PHP
           $utilisateurs = array_values(array_filter(
        $utilisateurs,
        fn (User $u) => in_array(
            $role,
            $u->getAssignableRoles(),
            true
        )
    ));
}

        return $this->json(array_map(fn (User $u) => $this->toArray($u), $utilisateurs));
    }

    #[Route('', name: 'api_users_create', methods: ['POST'])]
    public function create(
    Request $request,
    #[CurrentUser] User $currentUser
): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_ADMIN');

        $payload = json_decode($request->getContent(), true);
        if (!is_array($payload)) {
            return $this->json(['error' => true, 'message' => 'JSON invalide.'], 400);
        }

        try {
           $user = $this->userManagement->creer($payload, $currentUser);
        } catch (\DomainException $e) {
            return $this->json(['error' => true, 'message' => $e->getMessage()], 422);
        }

        return $this->json($this->toArray($user), 201);
    }

#[Route('/{id}/historique', name: 'api_users_history', methods: ['GET'])]
public function historique(
    string $id,
    #[CurrentUser] User $currentUser
): JsonResponse {
    $user = $this->findOrFail($id);

    $rolesCourants = $currentUser->getAssignableRoles();

    $estAdmin = in_array('ROLE_ADMIN', $rolesCourants, true);
    $estGerant = in_array('ROLE_GERANT', $rolesCourants, true);

    $magasinCourant = $currentUser->getMagasin();

    // Le gérant de l'entrepôt central a accès à tous les historiques.
    $estGerantCentral = $estGerant
        && $magasinCourant?->getType() === TypeMagasin::CENTRAL;

    // Chaque employé peut consulter son propre historique.
    $estSonPropreHistorique = $currentUser->getId()->equals(
        $user->getId()
    );

    $historiqueRepository = $this->em->getRepository(
        UserAssignmentHistory::class
    );

    // Construction de la requête avec l'identifiant UUID.
    $qb = $historiqueRepository
        ->createQueryBuilder('h')
        ->innerJoin('h.user', 'u')
        ->addSelect('u')
        ->leftJoin('h.modifiePar', 'a')
        ->addSelect('a')
        ->where('u.id = :userId')
        ->setParameter('userId', $user->getId(), 'uuid')
        ->orderBy('h.dateDebut', 'DESC');

    /*
     * ADMINISTRATEUR ET GÉRANT CENTRAL
     *
     * Accès à tous les historiques.
     */
    if (!$estAdmin && !$estGerantCentral && !$estSonPropreHistorique) {

        /*
         * GÉRANT D'UN POINT DE VENTE
         *
         * Il peut consulter l'historique complet
         * d'un employé ayant travaillé dans son magasin.
         */
        if (!$estGerant || !$magasinCourant) {
            throw $this->createAccessDeniedException(
                'Vous pouvez uniquement consulter votre propre historique.'
            );
        }

        // Vérifier que l'employé a déjà été affecté à ce magasin.
        $nombreAffectations = $historiqueRepository
            ->createQueryBuilder('h2')
            ->select('COUNT(h2.id)')
            ->innerJoin('h2.user', 'u2')
            ->where('u2.id = :userId')
            ->andWhere('h2.magasin = :magasin')
            ->setParameter('userId', $user->getId(), 'uuid')
            ->setParameter('magasin', $magasinCourant)
            ->getQuery()
            ->getSingleScalarResult();

        if ((int) $nombreAffectations === 0) {
            throw $this->createAccessDeniedException(
                "Cet employé n'a jamais été affecté à votre magasin."
            );
        }
    }

    $historique = $qb->getQuery()->getResult();

    return $this->json(array_map(
        fn (UserAssignmentHistory $h) => [
            'id' => (string) $h->getId(),

            'roles' => $h->getRoles(),

            'magasin' => $h->getMagasin()
                ? [
                    'id' => (string) $h->getMagasin()->getId(),
                    'nom' => $h->getMagasinNom(),
                ]
                : null,

            'magasinNom' => $h->getMagasinNom(),

            'dateDebut' => $h->getDateDebut()->format(DATE_ATOM),
            'dateFin' => $h->getDateFin()?->format(DATE_ATOM),

            'motif' => $h->getMotif(),

            'modifiePar' => $h->getModifiePar()
                ? [
                    'id' => (string) $h->getModifiePar()->getId(),
                    'nom' => $h->getModifiePar()->getNom(),
                    'prenom' => $h->getModifiePar()->getPrenom(),
                ]
                : null,
        ],
        $historique
    ));
}
    #[Route('/annuaire', name: 'api_users_directory', methods: ['GET'])]
public function annuaire(
    #[CurrentUser] User $currentUser
): JsonResponse {
    $utilisateurs = $this->users
        ->createQueryBuilder('u')
        ->leftJoin('u.magasin', 'm')
        ->addSelect('m')
        ->orderBy('m.nom', 'ASC')
        ->addOrderBy('u.nom', 'ASC')
        ->addOrderBy('u.prenom', 'ASC')
        ->getQuery()
        ->getResult();

    return $this->json(array_map(
        fn (User $user) => [
            'id' => (string) $user->getId(),
            'nom' => $user->getNom(),
            'prenom' => $user->getPrenom(),
            'roles' => $user->getAssignableRoles(),
            'magasin' => $user->getMagasin()
                ? [
                    'id' => (string) $user->getMagasin()->getId(),
                    'nom' => $user->getMagasin()->getNom(),
                ]
                : null,
        ],
        $utilisateurs
    ));
}

    #[Route('/{id}/actif', name: 'api_users_toggle_actif', methods: ['PATCH'])]
    public function toggleActif(string $id, Request $request, #[CurrentUser] User $currentUser): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_ADMIN');

        $user = $this->findOrFail($id);
        if ($user->getId()->equals($currentUser->getId())) {
            return $this->json(['error' => true, 'message' => 'Impossible de désactiver son propre compte.'], 422);
        }

       $payload = json_decode($request->getContent(), true) ?? [];

        try {
            $this->userManagement->definirActif(
                $user,
                (bool) ($payload['actif'] ?? false)
            );
        } catch (\DomainException $e) {
            return $this->json([
                'error' => true,
                'message' => $e->getMessage(),
            ], 422);
        }

        return $this->json($this->toArray($user));
    }

    private function findOrFail(string $id): User
    {
        $user = $this->users->find($id);
        if (!$user) {
            throw $this->createNotFoundException('Utilisateur introuvable.');
        }
        return $user;
    }

    private function toArray(User $user): array
    {
        return [
            'id' => (string) $user->getId(),
            'nom' => $user->getNom(),
            'prenom' => $user->getPrenom(),
            'email' => $user->getEmail(),
            'telephone' => $user->getTelephone(),
            'roles' => $user->getAssignableRoles(),
            'actif' => $user->isActif(),
            'magasin' => $user->getMagasin() ? ['id' => (string) $user->getMagasin()->getId(), 'nom' => $user->getMagasin()->getNom()] : null,
        ];
    }
}
