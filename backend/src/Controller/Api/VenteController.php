<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Entity\User;
use App\Entity\Vente;
use App\Enum\StatutVente;
use App\Enum\TypeVente;
use App\Repository\MagasinRepository;
use App\Repository\VenteRepository;
use App\Service\VenteService;
use App\Enum\CompanyInfo;
use Dompdf\Dompdf;
use Dompdf\Options;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[Route('/api/ventes')]
class VenteController extends AbstractController
{
    private const DEFAULT_LIMIT = 15;
    private const MAX_LIMIT = 50;

    public function __construct(
        private readonly VenteService $venteService,
        private readonly VenteRepository $ventes,
        private readonly MagasinRepository $magasins,
        private readonly string $cheminLogo,
    ) {
    }

    #[Route('', name: 'api_ventes_list', methods: ['GET'])]
    public function list(
        Request $request,
        #[CurrentUser] User $user
    ): JsonResponse {
        if (
            !$this->isGranted('ROLE_ADMIN')
            && !$this->isGranted('ROLE_GERANT')
             && !$this->isGranted('ROLE_CAISSIER')
              && !$this->isGranted('ROLE_VENDEUR')
        ) {
            throw $this->createAccessDeniedException();
        }

        $roles = $user->getRoles();
        $estAdmin = in_array('ROLE_ADMIN', $roles, true);

        $qb = $this->ventes
            ->createQueryBuilder('v');

        /*
         * =========================================================
         * FILTRE MAGASIN
         * =========================================================
         */

        if ($estAdmin) {
            $magasinFilter = trim(
                (string) $request->query->get('magasinId', '')
            );

            if ($magasinFilter !== '') {
                $magasin = $this->magasins->find($magasinFilter);

                if (!$magasin) {
                    return $this->json([
                        'error' => true,
                        'message' => 'Magasin introuvable.',
                    ], 404);
                }

                $qb
                    ->andWhere('v.magasin = :magasin')
                    ->setParameter(
                        'magasin',
                        $magasin->getId(),
                        'uuid'
                    );
            }
        } else {
            $magasin = $user->getMagasin();

            if (!$magasin) {
                return $this->json([
                    'items' => [],
                    'meta' => [
                        'total' => 0,
                        'page' => 1,
                        'limit' => self::DEFAULT_LIMIT,
                        'pages' => 1,
                    ],
                    'summary' => [
                        'montantTotal' => 0,
                        'nombreVentes' => 0,
                    ],
                ]);
            }

            $qb
                ->andWhere('v.magasin = :magasin')
                ->setParameter(
                    'magasin',
                    $magasin->getId(),
                    'uuid'
                );
        }

        /*
         * =========================================================
         * FILTRE STATUT
         * =========================================================
         */

        $statutStr = trim(
            (string) $request->query->get('statut', '')
        );

        if ($statutStr !== '') {
            $statutStrings = explode(
                ',',
                $statutStr
            );

            $validStatuts = [];

            foreach ($statutStrings as $value) {
                $statut = StatutVente::tryFrom(
                    trim($value)
                );

                if ($statut === null) {
                    return $this->json([
                        'error' => true,
                        'message' => sprintf(
                            'Statut invalide : %s.',
                            trim($value)
                        ),
                    ], 400);
                }

                $validStatuts[] = $statut->value;
            }

            if ($validStatuts) {
                $qb
                    ->andWhere(
                        'v.statut IN (:statuts)'
                    )
                    ->setParameter(
                        'statuts',
                        $validStatuts
                    );
            }
        }

        /*
         * =========================================================
         * FILTRE DATE
         * =========================================================
         */

        $startDateStr = trim(
            (string) $request->query->get(
                'startDate',
                ''
            )
        );

        $endDateStr = trim(
            (string) $request->query->get(
                'endDate',
                ''
            )
        );

        try {
            $startDate = $startDateStr !== ''
                ? new \DateTimeImmutable(
                    $startDateStr . ' 00:00:00'
                )
                : null;

            $endDate = $endDateStr !== ''
                ? new \DateTimeImmutable(
                    $endDateStr . ' 23:59:59'
                )
                : null;

            if (
                $startDate &&
                $endDate &&
                $startDate > $endDate
            ) {
                return $this->json([
                    'error' => true,
                    'message' =>
                        'La date de début ne peut pas être postérieure à la date de fin.',
                ], 400);
            }

            if ($startDate) {
                $qb
                    ->andWhere(
                        'v.date >= :startDate'
                    )
                    ->setParameter(
                        'startDate',
                        $startDate
                    );
            }

            if ($endDate) {
                $qb
                    ->andWhere(
                        'v.date <= :endDate'
                    )
                    ->setParameter(
                        'endDate',
                        $endDate
                    );
            }
        } catch (\Throwable) {
            return $this->json([
                'error' => true,
                'message' => 'Format de date invalide.',
            ], 400);
        }


        /*
        * =========================================================
        * FILTRE TYPE DE VENTE
        * =========================================================
        */

        $typeStr = trim(
            (string) $request->query->get('type', '')
        );

        if ($typeStr !== '') {
            $type = TypeVente::tryFrom($typeStr);

            if ($type === null) {
                return $this->json([
                    'error' => true,
                    'message' => 'Type de vente invalide.',
                ], 400);
            }

            $qb
                ->andWhere('v.type = :type')
                ->setParameter('type', $type);
        }

        /*
         * =========================================================
         * FILTRE MONTANT
         * =========================================================
         */

        $montantMin = $request->query->get(
            'montantMin'
        );

        $montantMax = $request->query->get(
            'montantMax'
        );

        if (
            $montantMin !== null &&
            $montantMin !== ''
        ) {
            if (
                !is_numeric($montantMin)
                || (float) $montantMin < 0
            ) {
                return $this->json([
                    'error' => true,
                    'message' =>
                        'Le montant minimum est invalide.',
                ], 400);
            }

            $qb
                ->andWhere(
                    'v.montantTotal >= :montantMin'
                )
                ->setParameter(
                    'montantMin',
                    (string) $montantMin
                );
        }

        if (
            $montantMax !== null &&
            $montantMax !== ''
        ) {
            if (
                !is_numeric($montantMax)
                || (float) $montantMax < 0
            ) {
                return $this->json([
                    'error' => true,
                    'message' =>
                        'Le montant maximum est invalide.',
                ], 400);
            }

            $qb
                ->andWhere(
                    'v.montantTotal <= :montantMax'
                )
                ->setParameter(
                    'montantMax',
                    (string) $montantMax
                );
        }

        /*
         * =========================================================
         * TRI
         * =========================================================
         */

        $sortBy = $request->query->get(
            'sortBy',
            'date'
        );

        $sortOrder = strtoupper(
            (string) $request->query->get(
                'sortOrder',
                'DESC'
            )
        );

        $allowedSorts = [
            'date' => 'v.date',
            'montant' => 'v.montantTotal',
            'numero' => 'v.numero',
            'statut' => 'v.statut',
        ];

        $sortField =
            $allowedSorts[$sortBy]
            ?? $allowedSorts['date'];

        if (!in_array(
            $sortOrder,
            ['ASC', 'DESC'],
            true
        )) {
            $sortOrder = 'DESC';
        }

        $qb
            ->orderBy(
                $sortField,
                $sortOrder
            )
            ->addOrderBy(
                'v.id',
                'DESC'
            );

        /*
         * =========================================================
         * PAGINATION
         * =========================================================
         */

        $page = max(
            1,
            $request->query->getInt(
                'page',
                1
            )
        );

        $limit = min(
            self::MAX_LIMIT,
            max(
                1,
                $request->query->getInt(
                    'limit',
                    self::DEFAULT_LIMIT
                )
            )
        );

        /*
         * COUNT
         */

        $qbCount = clone $qb;

        $qbCount
            ->select(
                'COUNT(DISTINCT v.id)'
            )
            ->resetDQLPart('orderBy');

        $total = (int)
            $qbCount
                ->getQuery()
                ->getSingleScalarResult();

        /*
         * SUMMARY
         *
         * Calculé sur tout le filtre,
         * pas uniquement sur la page affichée.
         */

        $qbSummary = clone $qb;

        $summary = $qbSummary
            ->select(
                'COUNT(DISTINCT v.id) AS nombreVentes,
                 COALESCE(SUM(v.montantTotal), 0) AS montantTotal'
            )
            ->resetDQLPart('orderBy')
            ->getQuery()
            ->getSingleResult();

        $qb
            ->setFirstResult(
                ($page - 1) * $limit
            )
            ->setMaxResults($limit);

        $ventes =
            $qb
                ->getQuery()
                ->getResult();

        $items = array_map(
            fn (Vente $vente) =>
                $this->toArray($vente),
            $ventes
        );

        return $this->json([
            'items' => $items,

            'meta' => [
                'total' => $total,
                'page' => $page,
                'limit' => $limit,
                'pages' => max(
                    1,
                    (int) ceil(
                        $total / $limit
                    )
                ),
            ],

            'summary' => [
                'nombreVentes' =>
                    (int) ($summary['nombreVentes'] ?? 0),

                'montantTotal' =>
                    (string) (
                        $summary['montantTotal']
                        ?? '0'
                    ),
            ],
        ]);
    }

    #[Route(
        '/{id}/encaisser',
        name: 'api_ventes_encaisser',
        methods: ['PATCH']
    )]
    public function encaisser(
        string $id
    ): JsonResponse {
        $this->denyAccessUnlessGranted(
            'ROLE_CAISSIER'
        );

        $vente =
            $this->findOrFail($id);

        $this->denyAccessUnlessGranted(
            'EDIT',
            $vente->getMagasin()
        );

        try {
            $this->venteService
                ->encaisser($vente);
        } catch (\DomainException $e) {
            return $this->json([
                'error' => true,
                'message' =>
                    $e->getMessage(),
            ], 422);
        }

        return $this->json(
            $this->toArray($vente)
        );
    }

    #[Route(
        '',
        name: 'api_ventes_create',
        methods: ['POST']
    )]
    public function create(
        Request $request,
        #[CurrentUser] User $caissier
    ): JsonResponse {
        $this->denyAccessUnlessGranted(
            'ROLE_CAISSIER'
        );

        $payload =
            json_decode(
                $request->getContent(),
                true
            ) ?? [];

        if (!is_array($payload)) {
            return $this->json([
                'error' => true,
                'message' =>
                    'JSON invalide.',
            ], 400);
        }

        $magasin =
            $this->magasins->find(
                $payload['magasinId'] ?? ''
            );

        if (!$magasin) {
            throw $this->createNotFoundException(
                'Magasin introuvable.'
            );
        }

        $this->denyAccessUnlessGranted(
            'EDIT',
            $magasin
        );

        try {
            $vente =
                $this->venteService->creer(
                    $magasin,
                    $caissier,
                    TypeVente::tryFrom(
                        $payload['type'] ?? 'detail'
                    ) ?? TypeVente::DETAIL,
                    $payload['lignes'] ?? [],
                    $payload['clientNom'] ?? null,
                    $payload['clientPrenom'] ?? null,
                    $payload['clientTelephone'] ?? null,
                );
        } catch (\DomainException $e) {
            return $this->json([
                'error' => true,
                'message' =>
                    $e->getMessage(),
            ], 422);
        }

        return $this->json(
            $this->toArray($vente),
            201
        );
    }

    private function logoPdf(): string
{
    if (
        !$this->cheminLogo
        || !file_exists($this->cheminLogo)
    ) {
        return '';
    }

    $extension = strtolower(
        pathinfo(
            $this->cheminLogo,
            PATHINFO_EXTENSION
        )
    );

    $mime = match ($extension) {
        'jpg', 'jpeg' => 'image/jpeg',
        'webp' => 'image/webp',
        default => 'image/png',
    };

    $contenu = file_get_contents(
        $this->cheminLogo
    );

    if ($contenu === false) {
        return '';
    }

    return sprintf(
        '<img src="data:%s;base64,%s" />',
        $mime,
        base64_encode($contenu)
    );
}

private function e(
    string $value
): string {
    return htmlspecialchars(
        $value,
        ENT_QUOTES,
        'UTF-8'
    );
}

private function libelleStatut(
    string $statut
): string {
    return match ($statut) {
        'commandee' => 'Commandée',
        'payee' => 'Payée',
        'livree' => 'Livrée',
        'annulee' => 'Annulée',
        'incident' => 'Incident',
        default => $statut,
    };
}

private function formatNombre(
    int $value
): string {
    return number_format(
        $value,
        0,
        ',',
        ' '
    );
}

private function formatMontantPdf(
    float $value
): string {
    return number_format(
        $value,
        0,
        ',',
        ' '
    );
}
    #[Route(
    '/export/pdf',
    name: 'api_ventes_export_pdf',
    methods: ['GET']
)]
public function exportPdf(
    Request $request,
    #[CurrentUser] User $user
): Response {
    if (
    !$this->isGranted('ROLE_ADMIN')
     && !$this->isGranted('ROLE_GERANT')
    && !$this->isGranted('ROLE_CAISSIER')
) {
    throw $this->createAccessDeniedException();
}

    $qb = $this->ventes
        ->createQueryBuilder('v');


    $magasinRapport = null;
    /*
     * =========================================================
     * PÉRIMÈTRE DU MAGASIN
     * =========================================================
     */

    $roles = $user->getRoles();

    $estAdmin = in_array(
        'ROLE_ADMIN',
        $roles,
        true
    );

    if ($estAdmin) {
        $magasinId = trim(
            (string) $request->query->get(
                'magasinId',
                ''
            )

        );

        if ($magasinId !== '') {
            $magasin = $this->magasins->find(
                $magasinId
            );

        $magasinRapport = $magasin;
            if (!$magasin) {
                return $this->json([
                    'error' => true,
                    'message' => 'Magasin introuvable.',
                ], 404);
            }

            $qb
                ->andWhere(
                    'v.magasin = :magasin'
                )
                ->setParameter(
                    'magasin',
                    $magasin->getId(),
                    'uuid'
                );
        }
    } else {
        $magasin = $user->getMagasin();
        $magasinRapport = $magasin;
        if (!$magasin) {
            return $this->json([
                'error' => true,
                'message' =>
                    'Aucun magasin associé à cet utilisateur.',
            ], 403);
        }

        $qb
            ->andWhere(
                'v.magasin = :magasin'
            )
            ->setParameter(
                'magasin',
                $magasin->getId(),
                'uuid'
            );
    }

    /*
     * =========================================================
     * FILTRE STATUT
     * =========================================================
     */

    $statutStr = trim(
        (string) $request->query->get(
            'statut',
            ''
        )
    );

    if ($statutStr !== '') {
        $statuts = [];

        foreach (
            explode(',', $statutStr)
            as $statutValue
        ) {
            $statut = StatutVente::tryFrom(
                trim($statutValue)
            );

            if ($statut === null) {
                return $this->json([
                    'error' => true,
                    'message' =>
                        sprintf(
                            'Statut invalide : %s.',
                            trim($statutValue)
                        ),
                ], 400);
            }

            $statuts[] = $statut->value;
        }

        if ($statuts) {
            $qb
                ->andWhere(
                    'v.statut IN (:statuts)'
                )
                ->setParameter(
                    'statuts',
                    $statuts
                );
        }
    }


        /*
        * =========================================================
        * FILTRE TYPE DE VENTE
        * =========================================================
        */

        $typeStr = trim(
            (string) $request->query->get('type', '')
        );

        if ($typeStr !== '') {
            $type = TypeVente::tryFrom($typeStr);

            if ($type === null) {
                return $this->json([
                    'error' => true,
                    'message' => 'Type de vente invalide.',
                ], 400);
            }

            $qb
                ->andWhere('v.type = :type')
                ->setParameter('type', $type);
        }


    /*
     * =========================================================
     * PÉRIODE
     * =========================================================
     */

    $startDateStr = trim(
        (string) $request->query->get(
            'startDate',
            ''
        )
    );

    $endDateStr = trim(
        (string) $request->query->get(
            'endDate',
            ''
        )
    );

    try {
        $debut = $startDateStr !== ''
            ? new \DateTimeImmutable(
                $startDateStr . ' 00:00:00'
            )
            : new \DateTimeImmutable(
                'first day of this month 00:00:00'
            );

        $fin = $endDateStr !== ''
            ? new \DateTimeImmutable(
                $endDateStr . ' 23:59:59'
            )
            : new \DateTimeImmutable(
                'today 23:59:59'
            );
    } catch (\Throwable) {
        return $this->json([
            'error' => true,
            'message' => 'Format de date invalide.',
        ], 400);
    }

    if ($debut > $fin) {
        return $this->json([
            'error' => true,
            'message' =>
                'La date de début ne peut pas être postérieure à la date de fin.',
        ], 400);
    }

    $qb
        ->andWhere(
            'v.date >= :debut'
        )
        ->setParameter(
            'debut',
            $debut
        )
        ->andWhere(
            'v.date <= :fin'
        )
        ->setParameter(
            'fin',
            $fin
        );

    /*
     * =========================================================
     * FILTRE MONTANT
     * =========================================================
     */

    $montantMin = $request->query->get(
        'montantMin'
    );

    $montantMax = $request->query->get(
        'montantMax'
    );

    if (
        $montantMin !== null
        && $montantMin !== ''
    ) {
        if (
            !is_numeric($montantMin)
            || (float) $montantMin < 0
        ) {
            return $this->json([
                'error' => true,
                'message' =>
                    'Le montant minimum est invalide.',
            ], 400);
        }

        $qb
            ->andWhere(
                'v.montantTotal >= :montantMin'
            )
            ->setParameter(
                'montantMin',
                (string) $montantMin
            );
    }

    if (
        $montantMax !== null
        && $montantMax !== ''
    ) {
        if (
            !is_numeric($montantMax)
            || (float) $montantMax < 0
        ) {
            return $this->json([
                'error' => true,
                'message' =>
                    'Le montant maximum est invalide.',
            ], 400);
        }

        $qb
            ->andWhere(
                'v.montantTotal <= :montantMax'
            )
            ->setParameter(
                'montantMax',
                (string) $montantMax
            );
    }

    /*
     * =========================================================
     * TRI
     * =========================================================
     */

    $sortBy = $request->query->get(
        'sortBy',
        'date'
    );

    $sortOrder = strtoupper(
        (string) $request->query->get(
            'sortOrder',
            'DESC'
        )
    );

    $allowedSorts = [
        'date' => 'v.date',
        'montant' => 'v.montantTotal',
        'numero' => 'v.numero',
        'statut' => 'v.statut',
        'type'   => 'v.type',
    ];

    $sortField =
        $allowedSorts[$sortBy]
        ?? $allowedSorts['date'];

    if (!in_array(
        $sortOrder,
        ['ASC', 'DESC'],
        true
    )) {
        $sortOrder = 'DESC';
    }

    $qb
        ->orderBy(
            $sortField,
            $sortOrder
        )
        ->addOrderBy(
            'v.id',
            'DESC'
        );

    /*
     * IMPORTANT :
     * aucune pagination ici.
     * Le PDF contient toutes les ventes
     * correspondant aux filtres.
     */

    $ventes = $qb
        ->getQuery()
        ->getResult();

    /*
     * =========================================================
     * TABLEAU HTML
     * =========================================================
     */

    $corps = '';
    $total = 0.0;

    foreach ($ventes as $vente) {
        $montant = (float)
            $vente->getMontantTotal();

        $total += $montant;

        $date = $vente
            ->getDate()
            ->setTimezone(
                new \DateTimeZone(
                    'Africa/Porto-Novo'
                )
            );

        $corps .= sprintf(
            '
            <tr>
                <td>%s</td>
                <td><strong>%s</strong></td>
                <td>%s</td>
                <td>%s</td>
                <td>
                    <span class="status status-%s">
                        %s
                    </span>
                </td>
                <td class="number">
                    %s F CFA
                </td>
            </tr>
            ',
            $this->e(
                $date->format(
                    'd/m/Y H:i'
                )
            ),
            $this->e(
                $vente->getNumero()
            ),
            $this->e(
                $vente
                    ->getMagasin()
                    ->getNom()
            ),
            $this->e(
                $vente
                    ->getType()
                    ->value
            ),
            $this->e(
                $vente
                    ->getStatut()
                    ->value
            ),
            $this->e(
                $this->libelleStatut(
                    $vente
                        ->getStatut()
                        ->value
                )
            ),
            number_format(
                $montant,
                0,
                ',',
                ' '
            ),
        );
    }

    if ($corps === '') {
        $corps = '
            <tr>
                <td
                    colspan="6"
                    class="empty-row"
                >
                    Aucune vente ne correspond
                    aux critères sélectionnés.
                </td>
            </tr>
        ';
    }

    /*
     * =========================================================
     * LOGO
     * =========================================================
     */

    $logoHtml = $this->logoPdf();

    /*
     * =========================================================
     * INFORMATIONS SOCIÉTÉ
     * =========================================================
     */

    $nomEntete = $magasinRapport
        ? $magasinRapport->getNom()
        : CompanyInfo::NOM;

    $adresseMagasin = $magasinRapport
        ? trim($magasinRapport->getAdresse())
        : '';

    $telephoneMagasin = $magasinRapport
        ? trim((string) $magasinRapport->getTelephone())
        : '';

    $adresseEntete = $adresseMagasin !== ''
        ? $adresseMagasin
        : CompanyInfo::ADRESSE;

    $telephoneEntete = $telephoneMagasin !== ''
        ? $telephoneMagasin
        : CompanyInfo::TELEPHONE;

    $libelleMagasin = $magasinRapport !== null
    ? 'Magasin : ' . $magasinRapport->getNom()
    : 'Tous les magasins';

    $libelleMagasin = $this->e($libelleMagasin);

    // Échapper les valeurs avant leur insertion dans le HTML.
    $adresseEntete = $this->e($adresseEntete);
    $telephoneEntete = $this->e($telephoneEntete);


    $nomSociete = $this->e(
        CompanyInfo::NOM
    );

    $slogan = $this->e(
        CompanyInfo::SLOGAN
    );

    $adresse = $this->e(
        CompanyInfo::ADRESSE
    );

    $telephone = $this->e(
        CompanyInfo::TELEPHONE
    );

    $email = $this->e(
        CompanyInfo::EMAIL
    );

    $site = $this->e(
        CompanyInfo::SITE
    );

    $ifu = $this->e(CompanyInfo::IFU);
    $rccm = $this->e(CompanyInfo::RCCM);

    $periode = sprintf(
        'Du %s au %s',
        $debut->format('d/m/Y'),
        $fin->format('d/m/Y')
    );

    $dateGeneration =
        (new \DateTimeImmutable())
            ->setTimezone(
                new \DateTimeZone(
                    'Africa/Porto-Novo'
                )
            )
            ->format(
                'd/m/Y à H:i'
            );

    /*
     * =========================================================
     * HTML PDF
     * =========================================================
     */

    $html = <<<HTML
<!DOCTYPE html>
<html lang="fr">

<head>
<meta charset="UTF-8">

<style>

    @page {
        margin: 115px 35px 80px 35px;
    }

    body {
        font-family: DejaVu Sans, sans-serif;
        font-size: 10px;
        color: #172033;
        margin: 0;
    }

    /* =====================================================
       HEADER
       ===================================================== */

    .header {
        position: fixed;
        top: -90px;
        left: 0;
        right: 0;
        height: 75px;
        border-bottom: 2px solid #172033;
    }

    .header-table {
        width: 100%;
        border-collapse: collapse;
    }

    .header-logo {
        width: 80px;
        vertical-align: middle;
    }

    .header-logo img {
        max-height: 52px;
        max-width: 75px;
    }

    .company-name {
        font-size: 17px;
        font-weight: bold;
        color: #172033;
    }

    .store-name {
        display: inline-block;
        margin-left: 200px;
        font-size: 14px;
        font-weight: 600;
        color: #142f58;
        vertical-align: middle;
    }

    .company-slogan {
        font-size: 9px;
        color: #667085;
        margin-top: 3px;
    }

    .company-contact {
        text-align: right;
        font-size: 8px;
        color: #667085;
        line-height: 1.45;
    }

    /* =====================================================
       FOOTER
       ===================================================== */

    .footer {
        position: fixed;
        bottom: -55px;
        left: 0;
        right: 0;
        height: 40px;
        border-top: 1px solid #D0D5DD;
        font-size: 8px;
        color: #667085;
    }

    .footer-table {
        width: 100%;
        border-collapse: collapse;
    }

    .footer-table td {
        vertical-align: middle;
    }

    .footer-left {
        width: 38%;
        text-align: left;
    }

    .footer-center {
        width: 30%;
        text-align: center;
        white-space: nowrap;
        font-weight: bold;
    }

    .footer-right {
        width: 32%;
        text-align: right;
    }
    /* =====================================================
       TITRE
       ===================================================== */

    .title-box {
        margin-bottom: 20px;
    }

    .title {
        font-size: 20px;
        font-weight: bold;
        color: #172033;
        margin-bottom: 5px;
    }

    .period {
        font-size: 10px;
        color: #667085;
    }

    /* =====================================================
       RÉSUMÉ
       ===================================================== */

    .summary-table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 22px;
    }

    .summary-card {
        width: 33.33%;
        padding: 10px;
        border: 1px solid #D0D5DD;
        background: #F8FAFC;
    }

    .summary-label {
        font-size: 8px;
        color: #667085;
    }

    .summary-value {
        margin-top: 4px;
        font-size: 15px;
        font-weight: bold;
        color: #172033;
    }

    /* =====================================================
       TABLEAU
       ===================================================== */

    table.data-table {
        width: 100%;
        border-collapse: collapse;
        margin-top: 15px;
    }

    .data-table th {
        background: #172033;
        color: #FFFFFF;
        font-weight: bold;
        padding: 8px 6px;
        border: 1px solid #172033;
        text-align: left;
    }

    .data-table td {
        padding: 7px 6px;
        border: 1px solid #D0D5DD;
    }

    .data-table tbody tr:nth-child(even) {
        background: #F8FAFC;
    }

    .number {
        text-align: right;
        white-space: nowrap;
    }

    .data-table tfoot td {
        background: #EEF2F6;
        font-weight: bold;
        border-top: 2px solid #172033;
    }

    .total-label {
        text-align: right;
    }

    .total-value {
        color: #172033;
    }

    /* =====================================================
       STATUTS
       ===================================================== */

    .status {
        font-size: 8px;
        font-weight: bold;
        padding: 3px 6px;
        border: 1px solid #D0D5DD;
    }

    .status-payee {
        color: #15803D;
        background: #F0FDF4;
        border-color: #BBF7D0;
    }

    .status-livree {
        color: #2563EB;
        background: #EFF6FF;
        border-color: #BFDBFE;
    }

    .status-commandee {
        color: #92400E;
        background: #FFFBEB;
        border-color: #FDE68A;
    }

    .status-annulee {
        color: #B91C1C;
        background: #FEF2F2;
        border-color: #FECACA;
    }

    .status-incident {
        color: #C2410C;
        background: #FFF7ED;
        border-color: #FED7AA;
    }

    .empty-row {
        text-align: center;
        padding: 30px !important;
        color: #667085;
    }

</style>
</head>

<body>

<!-- ======================================================
     HEADER
     ====================================================== -->

<div class="header">

    <table class="header-table">

        <tr>

            <td class="header-logo">
                {$logoHtml}
            </td>

            <td>

                <div class="company-name">
                    <span>{$nomSociete}</span>
                    <span class="store-name">{$libelleMagasin}</span>
                </div>
                <div class="company-slogan">
                    {$slogan}
                </div>

            </td>

            <td class="company-contact">
                {$adresseEntete}<br>
                {$telephoneEntete}<br>
                {$email}<br>
                {$site}
            </td>

        </tr>

    </table>

</div>

<!-- ======================================================
     FOOTER
     ====================================================== -->

<div class="footer">

    <table class="footer-table">

        <tr>

            <!-- GAUCHE : IDENTITÉ DE LA SOCIÉTÉ -->
            <td class="footer-left">
                {$nomSociete}
                —
                Comptoir Mondial de Distribution et de Services
            </td>

            <!-- CENTRE : IDENTIFIANTS LÉGAUX -->
            <td class="footer-center">
                IFU : {$ifu}
                —
                RCCM : {$rccm}
            </td>

            <!-- DROITE : DATE ET PAGINATION -->
            <td class="footer-right">
                Rapport du {$dateGeneration}
                — Page <span class="page-number"></span>
            </td>

        </tr>

    </table>

</div>

<!-- ======================================================
     TITRE
     ====================================================== -->

<div class="title-box">

    <div class="title">
        RAPPORT DES VENTES
    </div>

    <div class="period">
        Période : {$periode}
    </div>

</div>

<!-- ======================================================
     RÉSUMÉ
     ====================================================== -->

<table class="summary-table">

    <tr>

        <td class="summary-card">

            <div class="summary-label">
                NOMBRE DE VENTES
            </div>

            <div class="summary-value">
                {$this->formatNombre((int) count($ventes))}
            </div>

        </td>

        <td style="width: 10px;"></td>

        <td class="summary-card">

            <div class="summary-label">
                CHIFFRE D’AFFAIRES
            </div>

            <div class="summary-value">
                {$this->formatNombre((int) $total)} F CFA
            </div>

        </td>

        <td style="width: 10px;"></td>

        <td class="summary-card">

            <div class="summary-label">
                PÉRIODE
            </div>

            <div class="summary-value">
                {$periode}
            </div>

        </td>

    </tr>

</table>

<!-- ======================================================
     TABLEAU
     ====================================================== -->

<table class="data-table">

    <thead>

        <tr>

            <th>Date</th>
            <th>Numéro</th>
            <th>Magasin</th>
            <th>Type</th>
            <th>Statut</th>
            <th class="number">
                Montant
            </th>

        </tr>

    </thead>

    <tbody>

        {$corps}

    </tbody>

    <tfoot>

        <tr>

            <td
                colspan="5"
                class="total-label"
            >
                TOTAL
            </td>

            <td class="number total-value">
                {$this->formatMontantPdf($total)}
                F CFA
            </td>

        </tr>

    </tfoot>

</table>

</body>

</html>
HTML;

    $options = new Options();

    $options->set(
        'isRemoteEnabled',
        true
    );

    $options->set(
        'isHtml5ParserEnabled',
        true
    );

    $options->set(
        'defaultFont',
        'DejaVu Sans'
    );

    $dompdf = new Dompdf(
        $options
    );

    $dompdf->loadHtml(
        $html,
        'UTF-8'
    );

    /*
     * Même orientation que le rapport
     * de référence : paysage.
     */
    $dompdf->setPaper(
        'A4',
        'landscape'
    );

    $dompdf->render();

    return new Response(
        $dompdf->output(),
        Response::HTTP_OK,
        [
            'Content-Type' =>
                'application/pdf',

            'Content-Disposition' =>
                sprintf(
                    'attachment; filename="ventes-%s-%s.pdf"',
                    $debut->format('Y-m-d'),
                    $fin->format('Y-m-d')
                ),
        ]
    );
}

    #[Route(
        '/{id}',
        name: 'api_ventes_update',
        methods: ['PUT', 'PATCH']
    )]
    public function update(
        string $id,
        Request $request
    ): JsonResponse {
        $this->denyAccessUnlessGranted(
            'ROLE_CAISSIER'
        );

        $vente =
            $this->findOrFail($id);

        $this->denyAccessUnlessGranted(
            'EDIT',
            $vente->getMagasin()
        );

        $payload =
            json_decode(
                $request->getContent(),
                true
            );

        if (!is_array($payload)) {
            return $this->json([
                'error' => true,
                'message' =>
                    'JSON invalide.',
            ], 400);
        }

        try {
            $vente =
                $this->venteService->modifier(
                    $vente,
                    $payload['lignes'] ?? []
                );
        } catch (\DomainException $e) {
            return $this->json([
                'error' => true,
                'message' =>
                    $e->getMessage(),
            ], 422);
        }

        return $this->json(
            $this->toArray($vente)
        );
    }

    #[Route(
        '/numero/{numero}',
        name: 'api_ventes_show_by_numero',
        methods: ['GET']
    )]
    public function showByNumero(
        string $numero
    ): JsonResponse {
       if (
            !$this->isGranted('ROLE_VENDEUR')
            && !$this->isGranted('ROLE_CAISSIER')
        ) {
            throw $this->createAccessDeniedException();
        }
        $vente =
            $this->ventes->findOneBy([
                'numero' => $numero,
            ]);

        if (!$vente) {
            throw $this->createNotFoundException(
                'Aucune vente avec ce numéro.'
            );
        }

        $this->denyAccessUnlessGranted(
            'VIEW',
            $vente->getMagasin()
        );

        return $this->json(
            $this->toArray($vente)
        );
    }

    #[Route(
        '/{id}/livrer',
        name: 'api_ventes_livrer',
        methods: ['PATCH']
    )]
    public function livrer(
        string $id
    ): JsonResponse {
       if (
            !$this->isGranted('ROLE_VENDEUR')
            && !$this->isGranted('ROLE_CAISSIER')
        ) {
            throw $this->createAccessDeniedException(
                'Seuls les vendeurs et les caissiers peuvent livrer une vente.'
            );
        }

        $vente =
            $this->findOrFail($id);

        $this->denyAccessUnlessGranted(
            'EDIT',
            $vente->getMagasin()
        );

        try {
            $this->venteService
                ->marquerLivree($vente);
        } catch (\DomainException $e) {
            return $this->json([
                'error' => true,
                'message' =>
                    $e->getMessage(),
            ], 422);
        }

        return $this->json(
            $this->toArray($vente)
        );
    }

    #[Route(
        '/{id}/annuler',
        name: 'api_ventes_annuler',
        methods: ['PATCH']
    )]
    public function annuler(
        string $id
    ): JsonResponse {
        $this->denyAccessUnlessGranted(
            'ROLE_CAISSIER'
        );

        $vente =
            $this->findOrFail($id);

        $this->denyAccessUnlessGranted(
            'EDIT',
            $vente->getMagasin()
        );

        try {
            $this->venteService
                ->annuler($vente);
        } catch (\DomainException $e) {
            return $this->json([
                'error' => true,
                'message' =>
                    $e->getMessage(),
            ], 422);
        }

        return $this->json(
            $this->toArray($vente)
        );
    }

    private function findOrFail(
        string $id
    ): Vente {
        $vente =
            $this->ventes->find($id);

        if (!$vente) {
            throw $this->createNotFoundException(
                'Vente introuvable.'
            );
        }

        return $vente;
    }

    private function toArray(
        Vente $vente
    ): array {
        return [
            'id' =>
                (string) $vente->getId(),

            'numero' =>
                $vente->getNumero(),

            'magasin' => [
                'id' =>
                    (string) $vente
                        ->getMagasin()
                        ->getId(),

                'nom' =>
                    $vente
                        ->getMagasin()
                        ->getNom(),

                'telephone' =>
                    $vente
                        ->getMagasin()
                        ->getTelephone(),
            ],

            'caissier' =>
                $vente
                    ->getCaissier()
                    ->getNom(),

            'type' =>
                $vente
                    ->getType()
                    ->value,

            'statut' =>
                $vente
                    ->getStatut()
                    ->value,

            'date' =>
                $vente
                    ->getDate()
                    ->format(DATE_ATOM),

            'montantTotal' =>
                $vente
                    ->getMontantTotal(),

            'clientNom' =>
                $vente
                    ->getClientNom(),

            'clientPrenom' =>
                $vente
                    ->getClientPrenom(),

            'clientTelephone' =>
                $vente
                    ->getClientTelephone(),

            'lignes' => array_map(
                fn ($ligne) => [
                    'id' =>
                        (string) $ligne
                            ->getId(),

                    'produit' => [
                        'id' =>
                            (string) $ligne
                                ->getProduit()
                                ->getId(),

                        'nom' =>
                            $ligne
                                ->getProduit()
                                ->getNom(),

                        'categorie' =>
                            $ligne
                                ->getProduit()
                                ->getCategorie(),
                    ],

                    'quantite' =>
                        $ligne->getQuantite(),

                    'type' =>
                        $ligne
                            ->getType()
                            ->value,

                    'prixUnitaire' =>
                        $ligne
                            ->getPrixUnitaire(),
                ],
                $vente
                    ->getLignes()
                    ->toArray()
            ),
        ];
    }
}
