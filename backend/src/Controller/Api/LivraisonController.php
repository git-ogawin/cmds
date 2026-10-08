<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Entity\Livraison;
use App\Entity\Transfert;
use App\Entity\User;
use App\Enum\StatutLivraison;
use App\Enum\StatutTransfert;
use App\Repository\LivraisonRepository;
use App\Repository\TransfertRepository;
use App\Repository\UserRepository;
use App\Repository\VehiculeRepository;
use App\Service\IncidentMailer;
use App\Service\TransfertService;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Log\LoggerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Uid\Uuid;

#[Route('/api/livraisons')]
class LivraisonController extends AbstractController
{
    public function __construct(
        private readonly EntityManagerInterface $em,
        private readonly LivraisonRepository $livraisons,
        private readonly VehiculeRepository $vehicules,
        private readonly UserRepository $users,
        private readonly TransfertRepository $transferts,
        private readonly TransfertService $transfertService,
        private readonly IncidentMailer $incidentMailer,
        private readonly LoggerInterface $logger,
    ) {
    }

    /*
     * ============================================================
     * LISTE DES LIVRAISONS
     * ============================================================
     */

#[Route(
    '',
    name: 'api_livraisons_list',
    methods: ['GET']
)]
public function list(
    Request $request,
    #[CurrentUser] User $user
): JsonResponse {
    $roles = $user->getRoles();

    if (
        !in_array('ROLE_ADMIN', $roles, true)
        && !in_array('ROLE_GERANT', $roles, true)
        && !in_array('ROLE_CHAUFFEUR', $roles, true)
    ) {
        throw $this->createAccessDeniedException(
            'Vous n\'êtes pas autorisé à consulter les livraisons.'
        );
    }

    $qb = $this->livraisons
        ->createQueryBuilder('l');

    $estAdmin = in_array(
        'ROLE_ADMIN',
        $roles,
        true
    );

    /*
     * =========================================================
     * PÉRIMÈTRE
     * =========================================================
     */

    if ($estAdmin) {
        /*
         * ADMIN :
         * toutes les livraisons.
         */
    } elseif (
        in_array(
            'ROLE_GERANT',
            $roles,
            true
        )
    ) {
        /*
         * GERANT :
         * toutes les livraisons selon
         * la logique actuelle.
         */
    } else {
        /*
         * CHAUFFEUR :
         * uniquement ses propres tournées.
         */
       $qb
        ->andWhere('l.chauffeur = :chauffeur')
        ->setParameter(
            'chauffeur',
            $user->getId(),
            $this->em
                ->getClassMetadata(User::class)
                ->getTypeOfField('id')
        );
    }

    /*
     * =========================================================
     * FILTRE STATUT
     * =========================================================
     */

    $statut = trim(
        (string) $request
            ->query
            ->get(
                'statut',
                ''
            )
    );

    if ($statut !== '') {
        $statutEnum =
            StatutLivraison::tryFrom(
                $statut
            );

        if ($statutEnum === null) {
            return $this->json([
                'error' => true,
                'message' =>
                    'Statut de livraison invalide.',
            ], 400);
        }

        $qb
            ->andWhere(
                'l.statut = :statut'
            )
            ->setParameter(
                'statut',
                $statutEnum
            );
    }

    /*
     * =========================================================
     * FILTRE DATE UNIQUE
     *
     * Rétrocompatibilité avec :
     * ?date=2026-08-20
     * =========================================================
     */

    $date = trim(
        (string) $request
            ->query
            ->get(
                'date',
                ''
            )
    );

    /*
     * =========================================================
     * FILTRE PÉRIODE
     *
     * ?startDate=2026-08-01
     * &endDate=2026-08-20
     * =========================================================
     */

    $startDate = trim(
        (string) $request
            ->query
            ->get(
                'startDate',
                ''
            )
    );

    $endDate = trim(
        (string) $request
            ->query
            ->get(
                'endDate',
                ''
            )
    );

    try {
        /*
         * Si "date" est fourni et qu'aucune période
         * n'est renseignée, on applique le filtre
         * sur cette journée uniquement.
         */
        if (
            $date !== ''
            && $startDate === ''
            && $endDate === ''
        ) {
            $debut =
                new \DateTimeImmutable(
                    $date . ' 00:00:00'
                );

            $fin =
                new \DateTimeImmutable(
                    $date . ' 23:59:59'
                );

            $qb
                ->andWhere(
                    'l.dateDepart >= :debut'
                )
                ->andWhere(
                    'l.dateDepart <= :fin'
                )
                ->setParameter(
                    'debut',
                    $debut
                )
                ->setParameter(
                    'fin',
                    $fin
                );
        } else {
            /*
             * Période :
             * si startDate absent :
             * pas de limite inférieure.
             *
             * si endDate absent :
             * pas de limite supérieure.
             */
            $debut = null;
            $fin = null;

            if ($startDate !== '') {
                $debut =
                    new \DateTimeImmutable(
                        $startDate
                        . ' 00:00:00'
                    );
            }

            if ($endDate !== '') {
                $fin =
                    new \DateTimeImmutable(
                        $endDate
                        . ' 23:59:59'
                    );
            }

            if (
                $debut
                && $fin
                && $debut > $fin
            ) {
                return $this->json([
                    'error' => true,
                    'message' =>
                        'La date de début ne peut pas être postérieure à la date de fin.',
                ], 400);
            }

            if ($debut) {
                $qb
                    ->andWhere(
                        'l.dateDepart >= :debut'
                    )
                    ->setParameter(
                        'debut',
                        $debut
                    );
            }

            if ($fin) {
                $qb
                    ->andWhere(
                        'l.dateDepart <= :fin'
                    )
                    ->setParameter(
                        'fin',
                        $fin
                    );
            }
        }
    } catch (\Throwable) {
        return $this->json([
            'error' => true,
            'message' =>
                'Format de date invalide.',
        ], 400);
    }

    /*
     * =========================================================
     * TRI
     * =========================================================
     */

    $sortOrder =
        strtoupper(
            (string) $request
                ->query
                ->get(
                    'sortOrder',
                    'DESC'
                )
        );

    if (
        !in_array(
            $sortOrder,
            ['ASC', 'DESC'],
            true
        )
    ) {
        $sortOrder = 'DESC';
    }

    /*
     * Les livraisons sans date de départ
     * sont départagées par leur UUID.
     */
    $qb
        ->addOrderBy(
            'l.dateDepart',
            $sortOrder
        )
        ->addOrderBy(
            'l.id',
            'DESC'
        );

    /*
     * =========================================================
     * PAGINATION
     * =========================================================
     */

    $page = max(
        1,
        $request
            ->query
            ->getInt(
                'page',
                1
            )
    );

    $limit = min(
        50,
        max(
            1,
            $request
                ->query
                ->getInt(
                    'limit',
                    12
                )
        )
    );

    /*
     * =========================================================
     * TOTAL
     * =========================================================
     */

    $qbCount = clone $qb;

    $qbCount
        ->select(
            'COUNT(DISTINCT l.id)'
        )
        ->resetDQLPart(
            'orderBy'
        );

    $total = (int)
        $qbCount
            ->getQuery()
            ->getSingleScalarResult();

    $pages = max(
        1,
        (int) ceil(
            $total / $limit
        )
    );

    if ($page > $pages) {
        $page = $pages;
    }

    /*
     * =========================================================
     * DONNÉES DE LA PAGE
     * =========================================================
     */

    $offset =
        ($page - 1) * $limit;

    $livraisons =
        $qb
            ->setFirstResult(
                $offset
            )
            ->setMaxResults(
                $limit
            )
            ->getQuery()
            ->getResult();

    $items = array_map(
        fn (Livraison $livraison) =>
            $this->toArray($livraison),
        $livraisons
    );

    return $this->json([
        'items' => $items,

        'meta' => [
            'total' => $total,
            'page' => $page,
            'limit' => $limit,
            'pages' => $pages,
        ],
    ]);
}    /*
     * ============================================================
     * CREATION D'UNE TOURNEE
     * ============================================================
     */

    #[Route('', name: 'api_livraisons_create', methods: ['POST'])]
    public function create(
        Request $request
    ): JsonResponse {
        $this->denyAccessUnlessGranted('ROLE_GERANT');

        $payload = json_decode(
            $request->getContent(),
            true
        );

        if (!is_array($payload)) {
            return $this->json([
                'error' => true,
                'message' => 'JSON invalide.',
            ], 400);
        }

        $vehiculeId = trim(
            (string) ($payload['vehiculeId'] ?? '')
        );

        $chauffeurId = trim(
            (string) ($payload['chauffeurId'] ?? '')
        );

        /*
         * ========================================================
         * VEHICULE
         * ========================================================
         */

        $vehiculeUuid = Uuid::isValid($vehiculeId)
            ? Uuid::fromString($vehiculeId)
            : null;

        if ($vehiculeUuid === null) {
            return $this->json([
                'error' => true,
                'message' => 'Identifiant de véhicule invalide.',
            ], 422);
        }

        $vehicule = $this->vehicules->find(
            $vehiculeUuid
        );

        if (!$vehicule) {
            return $this->json([
                'error' => true,
                'message' => 'Véhicule introuvable.',
            ], 404);
        }

        /*
         * ========================================================
         * CHAUFFEUR
         * ========================================================
         */

        $chauffeurUuid = Uuid::isValid($chauffeurId)
            ? Uuid::fromString($chauffeurId)
            : null;

        if ($chauffeurUuid === null) {
            return $this->json([
                'error' => true,
                'message' => 'Identifiant de chauffeur invalide.',
            ], 422);
        }

        $chauffeur = $this->users->find(
            $chauffeurUuid
        );

        if (!$chauffeur) {
            return $this->json([
                'error' => true,
                'message' =>
                    'Chauffeur introuvable en base de données.',
            ], 404);
        }

        if (!$chauffeur->isActif()) {
            return $this->json([
                'error' => true,
                'message' =>
                    'Ce chauffeur est désactivé.',
            ], 422);
        }

        if (!in_array(
            'ROLE_CHAUFFEUR',
            $chauffeur->getRoles(),
            true
        )) {
            return $this->json([
                'error' => true,
                'message' =>
                    'L\'utilisateur sélectionné n\'est pas un chauffeur.',
            ], 422);
        }

        /*
         * ========================================================
         * TRANSFERTS
         * ========================================================
         */

        $transfertIds =
            $payload['transfertIds'] ?? [];

        if (
            !is_array($transfertIds)
            || count($transfertIds) === 0
        ) {
            return $this->json([
                'error' => true,
                'message' =>
                    'Au moins un transfert doit être sélectionné.',
            ], 422);
        }

        $livraison = new Livraison();

        $livraison
            ->setVehicule($vehicule)
            ->setChauffeur($chauffeur)
            ->setStatut(
                StatutLivraison::EN_PREPARATION
            );

        foreach ($transfertIds as $transfertId) {
            $transfertId = trim(
                (string) $transfertId
            );

            if (!Uuid::isValid($transfertId)) {
                continue;
            }

            $transfertUuid =
                Uuid::fromString($transfertId);

            $transfert =
                $this->transferts->find(
                    $transfertUuid
                );

            if (!$transfert) {
                continue;
            }

            if (
                $transfert->getStatut()
                !== StatutTransfert::EN_PREPARATION
            ) {
                continue;
            }

            /*
             * Un transfert déjà rattaché à une tournée
             * ne peut pas être réutilisé.
             */
            if ($transfert->getLivraison()!==  null) {
                continue;
            }

            $livraison->addTransfert(
                $transfert
            );
        }

        if (
            $livraison
                ->getTransferts()
                ->isEmpty()
        ) {
            return $this->json([
                'error' => true,
                'message' =>
                    'Aucun transfert en préparation valide sélectionné.',
            ], 422);
        }

        $this->em->persist(
            $livraison
        );

        $this->em->flush();

        return $this->json(
            $this->toArray($livraison),
            201
        );
    }

    /*
     * ============================================================
     * LISTE DES CHAUFFEURS
     * ============================================================
     */

    #[Route(
        '/chauffeurs',
        name: 'api_livraisons_chauffeurs',
        methods: ['GET']
    )]
    public function chauffeurs(
        #[CurrentUser] User $user
    ): JsonResponse {
        $roles = $user->getRoles();

        if (
            !in_array(
                'ROLE_ADMIN',
                $roles,
                true
            )
            && !in_array(
                'ROLE_GERANT',
                $roles,
                true
            )
        ) {
            throw $this->createAccessDeniedException(
                'Vous n\'êtes pas autorisé à consulter les chauffeurs.'
            );
        }

        /*
         * Aucun filtre de magasin ici.
         *
         * C'est volontaire :
         * un chauffeur n'a pas besoin d'être rattaché
         * à un magasin pour conduire une tournée.
         */
        $chauffeurs = $this->users
            ->createQueryBuilder('u')
            ->where('u.actif = :actif')
            ->setParameter('actif', true)
            ->orderBy('u.nom', 'ASC')
            ->addOrderBy('u.prenom', 'ASC')
            ->getQuery()
            ->getResult();

        $chauffeurs = array_values(
            array_filter(
                $chauffeurs,
                fn (User $u): bool =>
                    in_array(
                        'ROLE_CHAUFFEUR',
                        $u->getRoles(),
                        true
                    )
            )
        );

        return $this->json(
            array_map(
                fn (User $chauffeur): array => [
                    'id' =>
                        (string) $chauffeur->getId(),

                    'nom' =>
                        $chauffeur->getNom(),

                    'prenom' =>
                        $chauffeur->getPrenom(),

                    'telephone' =>
                        $chauffeur->getTelephone(),

                    'actif' =>
                        $chauffeur->isActif(),
                ],
                $chauffeurs
            )
        );
    }

    /*
     * ============================================================
     * CHANGEMENT DE STATUT
     * ============================================================
     */

    #[Route(
        '/{id}/statut',
        name: 'api_livraisons_update_statut',
        methods: ['PATCH']
    )]
    public function updateStatut(
        string $id,
        Request $request,
        #[CurrentUser] User $user
    ): JsonResponse {
        $this->denyAccessUnlessGranted(
            'ROLE_CHAUFFEUR'
        );

        $livraison =
            $this->livraisons->find($id);

        if (!$livraison) {
            throw $this->createNotFoundException(
                'Livraison introuvable.'
            );
        }

        $this->verifierAutorisationLivraison(
            $livraison,
            $user
        );

        $payload =
            json_decode(
                $request->getContent(),
                true
            );

        if (!is_array($payload)) {
            return $this->json([
                'error' => true,
                'message' => 'JSON invalide.',
            ], 400);
        }

        $nouveauStatut =
            StatutLivraison::tryFrom(
                (string) (
                    $payload['statut'] ?? ''
                )
            );

        if (!$nouveauStatut) {
            return $this->json([
                'error' => true,
                'message' => 'Statut invalide.',
            ], 422);
        }

        $statutActuel =
            $livraison->getStatut();

        /*
         * Un incident doit obligatoirement
         * passer par l'endpoint dédié.
         */
        if (
            $statutActuel
            === StatutLivraison::INCIDENT
        ) {
            return $this->json([
                'error' => true,
                'message' =>
                    'Cette livraison est en incident. '
                    . 'L’incident doit être résolu avant de reprendre la tournée.',
            ], 422);
        }

        $transitions = [
            StatutLivraison::EN_PREPARATION->value => [
                StatutLivraison::EN_ROUTE->value,
            ],

            StatutLivraison::EN_ROUTE->value => [
                StatutLivraison::LIVREE->value,
            ],

            StatutLivraison::LIVREE->value => [],

            StatutLivraison::INCIDENT->value => [],
        ];

        if (
            !in_array(
                $nouveauStatut->value,
                $transitions[
                    $statutActuel->value
                ] ?? [],
                true
            )
        ) {
            return $this->json([
                'error' => true,
                'message' => sprintf(
                    'Transition impossible : %s → %s.',
                    $statutActuel->value,
                    $nouveauStatut->value
                ),
            ], 422);
        }

        /*
         * ========================================================
         * EN PREPARATION -> EN ROUTE
         * ========================================================
         */

        if (
            $nouveauStatut
                === StatutLivraison::EN_ROUTE
            && $statutActuel
                === StatutLivraison::EN_PREPARATION
        ) {
            foreach (
                $livraison->getTransferts()
                as $transfert
            ) {
                if (
                    $transfert->getStatut()
                    !== StatutTransfert::EN_PREPARATION
                ) {
                    return $this->json([
                        'error' => true,
                        'message' => sprintf(
                            'Le transfert %s ne peut pas passer en route car son statut est "%s".',
                            (string) $transfert->getId(),
                            $transfert
                                ->getStatut()
                                ->value
                        ),
                    ], 422);
                }
            }

            foreach (
                $livraison->getTransferts()
                as $transfert
            ) {
                $transfert->setStatut(
                    StatutTransfert::EN_ROUTE
                );
            }

            $livraison->setStatut(
                StatutLivraison::EN_ROUTE
            );

            if (
                $livraison->getDateDepart()
                === null
            ) {
                $livraison->setDateDepart(
                    new \DateTimeImmutable()
                );
            }

            $this->em->flush();

            return $this->json(
                $this->toArray($livraison)
            );
        }

        /*
         * ========================================================
         * EN ROUTE -> LIVREE
         * ========================================================
         */

        if (
    $nouveauStatut
        === StatutLivraison::LIVREE
    && $statutActuel
        === StatutLivraison::EN_ROUTE
) {
    try {
        $this->em->wrapInTransaction(
            function () use (
                $livraison
            ): void {
                if (
                    $livraison
                        ->getTransferts()
                        ->isEmpty()
                ) {
                    throw new \DomainException(
                        'Cette livraison ne contient aucun transfert.'
                    );
                }

                foreach (
                    $livraison->getTransferts()
                    as $transfert
                ) {
                    if (
                        $transfert->getStatut()
                        !== StatutTransfert::LIVRE
                    ) {
                        throw new \DomainException(
                            sprintf(
                                'La tournée ne peut pas être terminée : le transfert %s n’a pas encore été réceptionné par son magasin destination.',
                                (string) $transfert->getMagasinSource()->getNom()
                            )
                        );
                    }
                }

                /*
                 * Tous les transferts sont maintenant LIVRE.
                 * La tournée peut être clôturée.
                 */
                $livraison->setStatut(
                    StatutLivraison::LIVREE
                );

                if (
                    $livraison->getDateArrivee()
                    === null
                ) {
                    $livraison->setDateArrivee(
                        new \DateTimeImmutable()
                    );
                }

                $this->em->flush();
            }
        );
    } catch (\DomainException $e) {
        return $this->json([
            'error' => true,
            'message' =>
                $e->getMessage(),
        ], 422);
    }

    return $this->json(
        $this->toArray($livraison)
    );
}
        return $this->json([
            'error' => true,
            'message' =>
                'Transition de livraison non prise en charge.',
        ], 422);
    }

    /*
     * ============================================================
     * SIGNALER UN INCIDENT
     * ============================================================
     */

    #[Route(
        '/{id}/incident',
        name: 'api_livraisons_signaler_incident',
        methods: ['POST']
    )]
    public function signalerIncident(
        string $id,
        Request $request,
        #[CurrentUser] User $user
    ): JsonResponse {
        $this->denyAccessUnlessGranted(
            'ROLE_CHAUFFEUR'
        );

        $livraison =
            $this->livraisons->find($id);

        if (!$livraison) {
            throw $this->createNotFoundException(
                'Livraison introuvable.'
            );
        }

        $this->verifierAutorisationLivraison(
            $livraison,
            $user
        );

        if (
            $livraison->getStatut()
            !== StatutLivraison::EN_ROUTE
        ) {
            return $this->json([
                'error' => true,
                'message' =>
                    'Un incident ne peut être signalé '
                    . 'que pendant une livraison en cours.',
            ], 422);
        }

        $payload =
            json_decode(
                $request->getContent(),
                true
            );

        if (!is_array($payload)) {
            return $this->json([
                'error' => true,
                'message' => 'JSON invalide.',
            ], 400);
        }

        $type = trim(
            (string) (
                $payload['type'] ?? ''
            )
        );

        $description = trim(
            (string) (
                $payload['description'] ?? ''
            )
        );

        if ($type === '') {
            return $this->json([
                'error' => true,
                'message' =>
                    'Le type d’incident est obligatoire.',
            ], 422);
        }

        if ($description === '') {
            return $this->json([
                'error' => true,
                'message' =>
                    'La description de l’incident est obligatoire.',
            ], 422);
        }

        /*
         * ========================================================
         * ENREGISTREMENT DE L'INCIDENT
         * ========================================================
         */

        $livraison
            ->setStatut(
                StatutLivraison::INCIDENT
            )
            ->setIncidentType($type)
            ->setIncidentDescription(
                $description
            )
            ->setDateIncident(
                new \DateTimeImmutable()
            )
            ->setIncidentResolution(null)
            ->setDateResolutionIncident(null);

        /*
         * Très important :
         * on sauvegarde d'abord l'incident.
         */
        $this->em->flush();

        /*
         * ========================================================
         * NOTIFICATION EMAIL
         * ========================================================
         *
         * Une panne du SMTP ou de Mailpit ne doit pas annuler
         * l'enregistrement de l'incident.
         */

        try {
            $this->incidentMailer
                ->envoyerIncident(
                    $livraison
                );
        } catch (\Throwable $e) {
            $this->logger->error(
                'Impossible d’envoyer la notification email d’incident.',
                [
                    'livraisonId' =>
                        (string) $livraison->getId(),

                    'chauffeurId' =>
                        (string) $user->getId(),

                    'type' =>
                        $type,

                    'exception' =>
                        $e,
                ]
            );
        }

        return $this->json(
            $this->toArray($livraison)
        );
    }

    /*
     * ============================================================
     * RESOLUTION D'UN INCIDENT
     * ============================================================
     */

    #[Route(
        '/{id}/incident/resoudre',
        name: 'api_livraisons_resoudre_incident',
        methods: ['PATCH']
    )]
    public function resoudreIncident(
        string $id,
        Request $request,
        #[CurrentUser] User $user
    ): JsonResponse {
        $roles = $user->getRoles();

        if (
            !in_array(
                'ROLE_ADMIN',
                $roles,
                true
            )
            && !in_array(
                'ROLE_GERANT',
                $roles,
                true
            )
        ) {
            throw $this->createAccessDeniedException(
                'Seul un administrateur ou un gérant peut résoudre un incident.'
            );
        }

        $livraison =
            $this->livraisons->find($id);

        if (!$livraison) {
            throw $this->createNotFoundException(
                'Livraison introuvable.'
            );
        }

        if (
            $livraison->getStatut()
            !== StatutLivraison::INCIDENT
        ) {
            return $this->json([
                'error' => true,
                'message' =>
                    'Cette livraison ne possède pas d’incident en cours.',
            ], 422);
        }

        $payload =
            json_decode(
                $request->getContent(),
                true
            );

        if (!is_array($payload)) {
            return $this->json([
                'error' => true,
                'message' => 'JSON invalide.',
            ], 400);
        }

        $resolution = trim(
            (string) (
                $payload['resolution'] ?? ''
            )
        );

        if ($resolution === '') {
            return $this->json([
                'error' => true,
                'message' =>
                    'La résolution de l’incident est obligatoire.',
            ], 422);
        }

        /*
         * Vérification de cohérence des transferts.
         */
        foreach (
            $livraison->getTransferts()
            as $transfert
        ) {
            if (
                $transfert->getStatut()
                !== StatutTransfert::EN_ROUTE
            ) {
                return $this->json([
                    'error' => true,
                    'message' => sprintf(
                        'Le transfert %s possède un statut incohérent ("%s").',
                        (string) $transfert->getId(),
                        $transfert
                            ->getStatut()
                            ->value
                    ),
                ], 422);
            }
        }

        $livraison
            ->setIncidentResolution(
                $resolution
            )
            ->setDateResolutionIncident(
                new \DateTimeImmutable()
            )
            ->setStatut(
                StatutLivraison::EN_ROUTE
            );

        $this->em->flush();

        return $this->json(
            $this->toArray($livraison)
        );
    }

    /*
     * ============================================================
     * AUTORISATION
     * ============================================================
     */

    private function verifierAutorisationLivraison(
        Livraison $livraison,
        User $user
    ): void {
        /*
         * L'administrateur peut intervenir sur toute livraison.
         *
         * Le chauffeur ne peut intervenir que sur
         * sa propre livraison.
         *
         * Aucun lien avec le magasin du chauffeur.
         */
        if (
            !in_array(
                'ROLE_ADMIN',
                $user->getRoles(),
                true
            )
            && !$livraison
                ->getChauffeur()
                ->getId()
                ->equals(
                    $user->getId()
                )
        ) {
            throw $this->createAccessDeniedException(
                'Vous ne pouvez pas modifier cette livraison.'
            );
        }
    }

    /*
     * ============================================================
     * FORMAT DATE
     * ============================================================
     */

    private function formatDate(
        ?\DateTimeImmutable $date
    ): ?string {
        if (!$date) {
            return null;
        }

        return $date
            ->setTimezone(
                new \DateTimeZone(
                    'Africa/Porto-Novo'
                )
            )
            ->format(
                'd/m/Y H:i'
            );
    }

    /*
     * ============================================================
     * SERIALISATION
     * ============================================================
     */

    private function toArray(
        Livraison $l
    ): array {
        return [
            'id' =>
                (string) $l->getId(),

            'vehicule' =>
                $l
                    ->getVehicule()
                    ->getImmatriculation(),

            'chauffeur' =>
                trim(
                    $l
                        ->getChauffeur()
                        ->getNom()
                    . ' '
                    . $l
                        ->getChauffeur()
                        ->getPrenom()
                ),

            'statut' =>
                $l
                    ->getStatut()
                    ->value,

            'dateDepart' =>
                $this->formatDate(
                    $l->getDateDepart()
                ),

            'dateArrivee' =>
                $this->formatDate(
                    $l->getDateArrivee()
                ),

            'incident' => [
                'type' =>
                    $l->getIncidentType(),

                'description' =>
                    $l
                        ->getIncidentDescription(),

                'date' =>
                    $this->formatDate(
                        $l->getDateIncident()
                    ),

                'resolution' =>
                    $l
                        ->getIncidentResolution(),

                'dateResolution' =>
                    $this->formatDate(
                        $l
                            ->getDateResolutionIncident()
                    ),
            ],

            'transferts' =>
                array_map(
                    fn (Transfert $t): array => [
                        'id' =>
                            (string) $t->getId(),

                        'source' =>
                            $t
                                ->getMagasinSource()
                                ->getNom(),

                        'destination' =>
                            $t
                                ->getMagasinDestination()
                                ->getNom(),

                        'statut' =>
                            $t
                                ->getStatut()
                                ->value,
                    ],
                    $l
                        ->getTransferts()
                        ->toArray()
                ),
        ];
    }
}
