<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Entity\Transfert;
use App\Entity\User;
use App\Enum\StatutTransfert;
use App\Repository\MagasinRepository;
use App\Service\TransfertService;
use App\Service\PrivilegeMagasinCentral;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[Route('/api/transferts')]
class TransfertController extends AbstractController
{
    private const LIMITE_MAX = 50;
    private const LIMITE_DEFAUT = 12;

    public function __construct(
        private readonly TransfertService $transfertService,
        private readonly MagasinRepository $magasins,
        private readonly EntityManagerInterface $em,
        private readonly PrivilegeMagasinCentral $privileges,
    ) {
    }

    #[Route('', name: 'api_transferts_list', methods: ['GET'])]
    public function list(
        Request $request,
        #[CurrentUser] User $user
    ): JsonResponse {
        if (
            !$this->isGranted('ROLE_GERANT')
            && !$this->isGranted('ROLE_CHAUFFEUR')
        ) {
            throw $this->createAccessDeniedException();
        }

        $qb = $this->em
            ->getRepository(Transfert::class)
            ->createQueryBuilder('t');

        $roles = $user->getRoles();
        $estAdmin = in_array('ROLE_ADMIN', $roles, true);
        $beneficiePrivileges = $estAdmin || $this->privileges->verifier($user);

        $magasinFilter = $request->query->get('magasinId');
        $direction = $request->query->get('direction');
        $attente = $request->query->getBoolean('attente');

        $magasinReference = null;

        /*
         * =========================================================
         * PÉRIMÈTRE DES MAGASINS
         * =========================================================
         */

        if ($beneficiePrivileges) {
            if ($magasinFilter) {
                $magasinReference = $this->magasins->find($magasinFilter);

                if (!$magasinReference) {
                    return $this->json([
                        'error' => true,
                        'message' => 'Magasin introuvable.',
                    ], 404);
                }
            }
        } else {
            /*
             * Le gérant reste limité à son magasin.
             *
             * Le chauffeur peut ne pas être rattaché à un magasin.
             * Dans ce cas, la liste générale des transferts reste vide,
             * ce qui est volontaire : la planification des tournées ne
             * passe pas par ce endpoint.
             */
            $magasinReference = $user->getMagasin();

            if (!$magasinReference) {
                return $attente
                    ? $this->json([])
                    : $this->json([
                        'items' => [],
                        'total' => 0,
                        'page' => 1,
                        'limite' => self::LIMITE_DEFAUT,
                    ]);
            }
        }

        /*
         * =========================================================
         * FILTRE MAGASIN / DIRECTION
         * =========================================================
         */

        if ($magasinReference) {
            $magasinUuid = $magasinReference->getId();

            if ($direction === 'entrant') {
                $qb
                    ->andWhere('t.magasinDestination = :magasin')
                    ->setParameter('magasin', $magasinUuid, 'uuid');
            } elseif ($direction === 'sortant') {
                $qb
                    ->andWhere('t.magasinSource = :magasin')
                    ->setParameter('magasin', $magasinUuid, 'uuid');
            } else {
                $qb
                    ->andWhere(
                        't.magasinSource = :magasin
                         OR t.magasinDestination = :magasin'
                    )
                    ->setParameter('magasin', $magasinUuid, 'uuid');
            }
        }

        /*
         * =========================================================
         * TRANSFERTS DISPONIBLES POUR UNE TOURNÉE
         * =========================================================
         *
         * IMPORTANT :
         * Cette route continue de retourner un tableau brut lorsque
         * attente=1 afin de ne pas casser LivraisonsAdminPage.
         */

        if ($attente) {
            $qb
                ->andWhere('t.statut = :statutEligible')
                ->setParameter(
                    'statutEligible',
                    StatutTransfert::EN_PREPARATION
                )
                ->andWhere('t.livraison IS NULL');
        }

        /*
         * =========================================================
         * FILTRE DATES
         * =========================================================
         */

        $startDateStr = trim((string) $request->query->get('startDate', ''));
        $endDateStr = trim((string) $request->query->get('endDate', ''));

        try {
            $start = $startDateStr !== ''
                ? new \DateTimeImmutable($startDateStr . ' 00:00:00')
                : null;

            $end = $endDateStr !== ''
                ? new \DateTimeImmutable($endDateStr . ' 23:59:59')
                : null;

            if ($start && $end && $start > $end) {
                return $this->json([
                    'error' => true,
                    'message' => 'La date de début ne peut pas être postérieure à la date de fin.',
                ], 400);
            }

            if ($start) {
                $qb
                    ->andWhere('t.date >= :start')
                    ->setParameter('start', $start);
            }

            if ($end) {
                $qb
                    ->andWhere('t.date <= :end')
                    ->setParameter('end', $end);
            }
        } catch (\Throwable) {
            return $this->json([
                'error' => true,
                'message' => 'Format de date invalide.',
            ], 400);
        }

        $qb->orderBy('t.date', 'DESC');

        /*
         * =========================================================
         * CAS SPÉCIAL : ATTENTE=1
         * =========================================================
         *
         * Pas de pagination pour la planification.
         * L'ancien contrat frontend est conservé :
         * GET /api/transferts?attente=1 => tableau []
         */

        if ($attente) {
            $transferts = $qb
                ->setMaxResults(self::LIMITE_MAX)
                ->getQuery()
                ->getResult();

            $data = $this->mapperTransferts(
                $transferts,
                $user,
                $beneficiePrivileges,
            );

            return $this->json($data);
        }

        /*
         * =========================================================
         * PAGINATION DE L'HISTORIQUE
         * =========================================================
         */

        $page = max(
            1,
            $request->query->getInt('page', 1)
        );

        $limite = min(
            self::LIMITE_MAX,
            max(
                1,
                $request->query->getInt(
                    'limite',
                    self::LIMITE_DEFAUT
                )
            )
        );

        $qbCount = clone $qb;

        $total = (int) $qbCount
            ->select('COUNT(t.id)')
            ->getQuery()
            ->getSingleScalarResult();

        $offset = ($page - 1) * $limite;

        $transferts = $qb
            ->setFirstResult($offset)
            ->setMaxResults($limite)
            ->getQuery()
            ->getResult();

        $data = $this->mapperTransferts(
            $transferts,
            $user,
            $beneficiePrivileges,
        );

        return $this->json([
            'items' => $data,
            'total' => $total,
            'page' => $page,
            'limite' => $limite,
            'pages' => max(
                1,
                (int) ceil($total / $limite)
            ),
        ]);
    }

    #[Route('', name: 'api_transferts_create', methods: ['POST'])]
   public function create(Request $request, #[CurrentUser] User $user): JsonResponse
     {
        $this->denyAccessUnlessGranted('ROLE_GERANT');

        $payload = json_decode(
            $request->getContent(),
            true
        ) ?? [];

        if (!is_array($payload)) {
            return $this->json([
                'error' => true,
                'message' => 'JSON invalide.',
            ], 400);
        }

        $source = $this->magasins->find(
            $payload['magasinSourceId'] ?? ''
        );

        $destination = $this->magasins->find(
            $payload['magasinDestinationId'] ?? ''
        );

        if (!$source || !$destination) {
            throw $this->createNotFoundException(
                'Magasin source ou destination introuvable.'
            );
        }

        if ($source->getId()->equals($destination->getId())) {
            return $this->json([
                'error' => true,
                'message' => 'Le magasin source et le magasin destination doivent être différents.',
            ], 422);
        }

        /*
         * Le gérant ne peut transférer que depuis
         * son magasin autorisé.
         */
         if (!$this->isGranted('ROLE_ADMIN') && !$this->privileges->verifier($user)) {
        $this->denyAccessUnlessGranted('EDIT', $source);
    }


        $lignes = $payload['lignes'] ?? [];

        if (!is_array($lignes) || count($lignes) === 0) {
            return $this->json([
                'error' => true,
                'message' => 'Au moins un produit doit être ajouté au transfert.',
            ], 422);
        }

        try {
            $transfert = $this->transfertService->creer(
                $source,
                $destination,
                $lignes
            );
        } catch (\DomainException $e) {
            return $this->json([
                'error' => true,
                'message' => $e->getMessage(),
            ], 422);
        }

        return $this->json([
            'id' => (string) $transfert->getId(),
            'statut' => $transfert->getStatut()->value,
            'message' => 'Transfert créé — stock retiré du magasin source et en attente de réception par le magasin destination.',
        ], 201);
    }

    #[Route(
        '/{id}/confirmer',
        name: 'api_transferts_confirmer',
        methods: ['PATCH']
    )]
   public function confirmer(string $id, #[CurrentUser] User $user): JsonResponse
    {
        $this->denyAccessUnlessGranted('ROLE_GERANT');

        $transfert = $this->findOrFail($id);

       if (!$this->isGranted('ROLE_ADMIN') && !$this->privileges->verifier($user)) {
        $this->denyAccessUnlessGranted('EDIT', $transfert->getMagasinDestination());
    }

        if (
                !in_array(
                    $transfert->getStatut(),
                    [
                        StatutTransfert::EN_PREPARATION,
                        StatutTransfert::EN_ROUTE,
                    ],
                    true
                )
            ) {
                return $this->json([
                    'error' => true,
                    'message' =>
                        'Seul un transfert en préparation ou en route peut être confirmé.',
                ], 422);
            }
        try {
            $this->transfertService->confirmerReception(
                $transfert
            );
        } catch (\DomainException $e) {
            return $this->json([
                'error' => true,
                'message' => $e->getMessage(),
            ], 422);
        }

        return $this->json([
            'message' => 'Réception confirmée, stock mis à jour.',
            'id' => (string) $transfert->getId(),
            'statut' => $transfert->getStatut()->value,
        ]);
    }

   #[Route(
    '/{id}/annuler',
    name: 'api_transferts_annuler',
    methods: ['PATCH']
)]
public function annuler(
    string $id,
    #[CurrentUser] User $user
): JsonResponse {
    $this->denyAccessUnlessGranted('ROLE_GERANT');

    $transfert = $this->findOrFail($id);

    /*
     * =========================================================
     * UN TRANSFERT RATTACHÉ À UNE LIVRAISON
     * NE PEUT PLUS ÊTRE ANNULÉ ICI
     * =========================================================
     */
    if ($transfert->getLivraison() !== null) {
        return $this->json([
            'error' => true,
            'message' =>
                'Ce transfert est affecté à une livraison et ne peut plus être annulé directement. '
                . 'La réception doit être gérée par la livraison.',
        ], 422);
    }

    /*
     * =========================================================
     * AUTORISATION
     * =========================================================
     *
     * ADMIN :
     * accès complet.
     *
     * GÉRANT CENTRAL :
     * accès complet selon sa logique métier.
     *
     * AUTRE GÉRANT :
     * uniquement son magasin source.
     */
    if (
        !$this->isGranted('ROLE_ADMIN')
        && !$this->privileges->verifier($user)
    ) {
        $this->denyAccessUnlessGranted(
            'EDIT',
            $transfert->getMagasinSource()
        );
    }

    /*
     * =========================================================
     * VALIDATION DU STATUT
     * =========================================================
     */
    if (
        !in_array(
            $transfert->getStatut(),
            [
                StatutTransfert::EN_PREPARATION,
                StatutTransfert::EN_ROUTE,
            ],
            true
        )
    ) {
        return $this->json([
            'error' => true,
            'message' => sprintf(
                'Le transfert ne peut pas être annulé depuis le statut "%s".',
                $transfert->getStatut()->value
            ),
        ], 422);
    }

    try {
        $this->transfertService->annuler(
            $transfert
        );
    } catch (\DomainException $e) {
        return $this->json([
            'error' => true,
            'message' => $e->getMessage(),
        ], 422);
    }

    return $this->json([
        'message' =>
            'Transfert annulé, stock restitué au magasin source.',
        'id' =>
            (string) $transfert->getId(),
        'statut' =>
            $transfert->getStatut()->value,
    ]);
}
    /**
     * @param array<Transfert> $transferts
     */
    private function mapperTransferts(
        array $transferts,
        User $user,
        bool $beneficiePrivileges,
    ): array {
        $magasinIdUtilisateur = $user
            ->getMagasin()
            ?->getId();

        return array_map(
            function (Transfert $t) use (
                $beneficiePrivileges,
                $magasinIdUtilisateur
            ): array {
                $estSource =
                    $beneficiePrivileges
                    || (
                        $magasinIdUtilisateur
                        && $magasinIdUtilisateur->equals(
                            $t->getMagasinSource()->getId()
                        )
                    );

                $estDestination =
                    $beneficiePrivileges
                    || (
                        $magasinIdUtilisateur
                        && $magasinIdUtilisateur->equals(
                            $t->getMagasinDestination()->getId()
                        )
                    );

                $enAttente = in_array(
                    $t->getStatut(),
                    [
                        StatutTransfert::EN_PREPARATION,
                        StatutTransfert::EN_ROUTE,
                    ],
                    true
                );

                /*
                 * Correction importante :
                 * un transfert affecté à une tournée ne peut plus
                 * être confirmé ou annulé directement.
                 */
                $peutAgir =
                    ($t->getLivraison() !== null ||
                    $t->getLivraison() === null)
                    && $enAttente;

                return [
                    'id' => (string) $t->getId(),

                    'date' => $t
                        ->getDate()
                        ->setTimezone(
                            new \DateTimeZone('Africa/Porto-Novo')
                        )
                        ->format('d/m/Y H:i'),

                    'statut' =>
                        $t->getStatut()->value,

                    'magasinSource' =>
                        $t->getMagasinSource()->getNom(),

                    'magasinSourceId' =>
                        (string) $t
                            ->getMagasinSource()
                            ->getId(),

                    'magasinDestination' =>
                        $t->getMagasinDestination()->getNom(),

                    'magasinDestinationId' =>
                        (string) $t
                            ->getMagasinDestination()
                            ->getId(),

                    'livraisonId' =>
                        $t->getLivraison()
                            ? (string) $t
                                ->getLivraison()
                                ->getId()
                            : null,

                    'lignes' => array_map(
                        static function ($ligne): array {
                            $produit =
                                $ligne->getProduit();

                            $equivalence = sprintf(
                                '%s %s/%s',
                                $produit->getEquivalence(),
                                $produit->getUniteDetail(),
                                $produit->getUniteGros()
                            );

                            return [
                                'produit' =>
                                    $produit->getNom(),

                                'categorie' =>
                                    $produit->getCategorie(),

                                'quantite' =>
                                    $ligne->getQuantite(),

                                'uniteDetail' =>
                                    $produit->getUniteDetail(),

                                'uniteGros' =>
                                    $produit->getUniteGros(),

                                'equivalence' =>
                                    $produit->getEquivalence(),

                                'uniteEquivalence' =>
                                    $equivalence,
                            ];
                        },
                        $t->getLignes()->toArray()
                    ),


                    'peutConfirmer' =>
                        $estDestination
                        && $peutAgir,

                    'peutAnnuler' =>
                        $estSource
                        && $peutAgir,

                    'estAffecteLivraison' =>
                        $t->getLivraison() !== null,
                ];
            },
            $transferts
        );
    }

    private function findOrFail(string $id): Transfert
    {
        $transfert = $this->em
            ->getRepository(Transfert::class)
            ->find($id);

        if (!$transfert) {
            throw $this->createNotFoundException(
                'Transfert introuvable.'
            );
        }

        return $transfert;
    }
}
