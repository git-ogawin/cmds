<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Entity\Achat;
use App\Entity\User;
use App\Enum\TypeMagasin;
use App\Enum\CompanyInfo;
use Dompdf\Options;
use App\Repository\AchatRepository;
use App\Repository\MagasinRepository;
use App\Service\AchatService;
use Dompdf\Dompdf;
use Doctrine\ORM\QueryBuilder;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[Route('/api/achats')]
class AchatController extends AbstractController
{
    private const DEFAULT_LIMIT = 12;
    private const MAX_LIMIT = 50;

    public function __construct(
        private readonly AchatService $achatService,
        private readonly AchatRepository $achats,
        private readonly MagasinRepository $magasins,
        private readonly string $cheminLogo,
        private readonly string $expediteurNom = 'CMDS SARL',
        private readonly string $ifu = '3202465734332',
    ) {
    }

    /**
     * Création d'un achat.
     *
     * Seul l'administrateur peut créer un achat.
     * L'achat est toujours enregistré au magasin central.
     */
    #[Route('', name: 'api_achats_create', methods: ['POST'])]
    public function create(
        Request $request,
        #[CurrentUser] User $user
    ): JsonResponse {
        $this->denyAccessUnlessGranted('ROLE_ADMIN');

        $magasinCentral = $this->magasins->findOneBy([
            'type' => TypeMagasin::CENTRAL,
            'actif' => true,
        ]);

        if (!$magasinCentral) {
            return $this->json([
                'error' => true,
                'message' => 'Aucun magasin central actif configuré.',
            ], 500);
        }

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

        $fournisseur = trim(
            (string) ($payload['fournisseur'] ?? '')
        );

        if ($fournisseur === '') {
            return $this->json([
                'error' => true,
                'message' => 'Le fournisseur est obligatoire.',
            ], 422);
        }

        $lignes = $payload['lignes'] ?? [];

        if (!is_array($lignes) || count($lignes) === 0) {
            return $this->json([
                'error' => true,
                'message' => 'Au moins un produit doit être ajouté à l’achat.',
            ], 422);
        }

        try {
            $achat = $this->achatService->creer(
                $magasinCentral,
                $user,
                $fournisseur,
                $lignes
            );
        } catch (\DomainException $e) {
            return $this->json([
                'error' => true,
                'message' => $e->getMessage(),
            ], 422);
        }

        return $this->json(
            $this->toArray($achat),
            201
        );
    }

    /**
     * Historique paginé des achats.
     *
     * Paramètres :
     * - page
     * - limit
     * - startDate : YYYY-MM-DD
     * - endDate   : YYYY-MM-DD
     */
    #[Route('', name: 'api_achats_list', methods: ['GET'])]
    public function list(
        Request $request,
        #[CurrentUser] User $user
    ): JsonResponse {
        $this->verifierAcces($user);

        $page = max(
            1,
            (int) $request->query->get('page', 1)
        );

        $limit = (int) $request->query->get(
            'limit',
            self::DEFAULT_LIMIT
        );

        $limit = max(
            1,
            min(self::MAX_LIMIT, $limit)
        );

        $startDateString = trim(
            (string) $request->query->get(
                'startDate',
                ''
            )
        );

        $endDateString = trim(
            (string) $request->query->get(
                'endDate',
                ''
            )
        );

        try {
            $timezone = new \DateTimeZone(
                'Africa/Porto-Novo'
            );

            $startDate = $startDateString !== ''
                ? new \DateTimeImmutable(
                    $startDateString . ' 00:00:00',
                    $timezone
                )
                : null;

            $endDate = $endDateString !== ''
                ? new \DateTimeImmutable(
                    $endDateString . ' 23:59:59',
                    $timezone
                )
                : null;
        } catch (\Throwable) {
            return $this->json([
                'error' => true,
                'message' => 'Format de date invalide. Utilisez YYYY-MM-DD.',
            ], 400);
        }

        if (
            $startDate !== null
            && $endDate !== null
            && $startDate > $endDate
        ) {
            return $this->json([
                'error' => true,
                'message' => 'La date de début ne peut pas être postérieure à la date de fin.',
            ], 400);
        }

        $qb = $this->creerQueryHistorique(
            $startDate,
            $endDate
        );

        /*
         * -----------------------------------------------------
         * TOTAL DES ACHATS
         * -----------------------------------------------------
         */
        $qbCount = clone $qb;

        $qbCount
            ->resetDQLPart('select')
            ->resetDQLPart('orderBy')
            ->select('COUNT(DISTINCT a.id)');

        $total = (int) $qbCount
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
         * -----------------------------------------------------
         * KPI DE LA PÉRIODE
         * -----------------------------------------------------
         */
        $qbKpi = clone $qb;

        $qbKpi
            ->resetDQLPart('select')
            ->resetDQLPart('orderBy')
            ->leftJoin(
                'a.lignes',
                'kpiLigne'
            )
            ->select(
                'COALESCE(SUM(a.montantTotal), 0) AS totalMontant'
            )
            ->addSelect(
                'COUNT(DISTINCT a.id) AS nombreAchats'
            )
            ->addSelect(
                'COUNT(DISTINCT kpiLigne.id) AS nombreLignes'
            )
            ->addSelect(
                'COUNT(DISTINCT a.fournisseur) AS nombreFournisseurs'
            );

        $kpi = $qbKpi
            ->getQuery()
            ->getSingleResult();

        /*
         * -----------------------------------------------------
         * PAGE COURANTE
         * -----------------------------------------------------
         */
        $qb
            ->setFirstResult(
                ($page - 1) * $limit
            )
            ->setMaxResults($limit);

        $achats = $qb
            ->getQuery()
            ->getResult();

        return $this->json([
            'items' => array_map(
                fn (Achat $achat) =>
                    $this->toArrayResume($achat),
                $achats
            ),

            'meta' => [
                'total' => $total,
                'page' => $page,
                'limit' => $limit,
                'pages' => $pages,
            ],

            'kpis' => [
                'total' => (string) (
                    $kpi['totalMontant'] ?? 0
                ),

                'nombreAchats' => (int) (
                    $kpi['nombreAchats'] ?? 0
                ),

                'nombreLignes' => (int) (
                    $kpi['nombreLignes'] ?? 0
                ),

                'nombreFournisseurs' => (int) (
                    $kpi['nombreFournisseurs'] ?? 0
                ),
            ],
        ]);
    }

    /**
     * Détail d'un achat.
     */
    #[Route(
        '/{id}',
        name: 'api_achats_show',
        methods: ['GET']
    )]
    public function show(
        string $id,
        #[CurrentUser] User $user
    ): JsonResponse {
        $this->verifierAcces($user);

        return $this->json(
            $this->toArray(
                $this->findOrFail($id)
            )
        );
    }

    /**
     * Export PDF.
     */
    #[Route(
        '/{id}/export/pdf',
        name: 'api_achats_export_pdf',
        methods: ['GET']
    )]
    public function exportPdf(
        string $id,
        #[CurrentUser] User $user
    ): Response {
        $this->verifierAcces($user);

        $achat = $this->findOrFail($id);
        $magasin = $achat->getMagasin();

        $lignesHtml = '';

        foreach ($achat->getLignes() as $ligne) {
            $produit = $ligne->getProduit();

            $uniteEquivalence = sprintf(
                '%s %s/%s',
                $produit->getEquivalence(),
                $produit->getUniteDetail(),
                $produit->getUniteGros()
            );

            $quantite =
                (float) $ligne->getQuantite();

            $prixUnitaire =
                (float) $ligne->getPrixUnitaire();

            $sousTotal =
                $quantite * $prixUnitaire;

            $lignesHtml .= sprintf(
                '
                <tr>
                    <td>
                        <strong>%s</strong><br>
                        <span class="muted">%s</span>
                    </td>
                    <td>%s</td>
                    <td>%s</td>
                    <td>%s F</td>
                    <td>%s F</td>
                </tr>',
                $this->e(
                    $produit->getNom()
                ),
                $this->e(
                    $produit->getCategorie()
                ),
                $this->e(
                    $uniteEquivalence
                ),
                $ligne->getQuantite(),
                number_format(
                    $prixUnitaire,
                    0,
                    ',',
                    ' '
                ),
                number_format(
                    $sousTotal,
                    0,
                    ',',
                    ' '
                )
            );
        }

                /*
                * =========================================================
                * LOGO
                * =========================================================
                */

                $logoHtml = '';

                if (
                    $this->cheminLogo !== ''
                    && file_exists($this->cheminLogo)
                ) {
                    $extension = strtolower(
                        pathinfo($this->cheminLogo, PATHINFO_EXTENSION)
                    );

                    $mime = match ($extension) {
                        'jpg', 'jpeg' => 'image/jpeg',
                        'webp' => 'image/webp',
                        default => 'image/png',
                    };

                    $contenuLogo = file_get_contents($this->cheminLogo);

                    if ($contenuLogo !== false) {
                        $logoHtml = sprintf(
                            '<img src="data:%s;base64,%s" alt="Logo CMDS" />',
                            $mime,
                            base64_encode($contenuLogo)
                        );
                    }
                }

                /*
                * =========================================================
                * DATE ET MONTANT
                * =========================================================
                */

                $timezone = new \DateTimeZone('Africa/Porto-Novo');

                $date = $achat
                    ->getDate()
                    ->setTimezone($timezone);

                $total = $this->formaterMontant(
                    $achat->getMontantTotal()
                );

                $dateGeneration = (new \DateTimeImmutable())
                    ->setTimezone($timezone)
                    ->format('d/m/Y à H:i');

                /*
                * =========================================================
                * IDENTITÉ DE L'ENTREPRISE
                * =========================================================
                */

                $nomSociete = $this->e($this->expediteurNom);

                $slogan = $this->e(CompanyInfo::SLOGAN);

                $nomMagasin = $this->e($magasin->getNom());

                $adresseMagasin = trim(
                    (string) $magasin->getAdresse()
                );

                $telephoneMagasin = trim(
                    (string) $magasin->getTelephone()
                );

                $adresseEntete = $this->e(
                    $adresseMagasin !== ''
                        ? $adresseMagasin
                        : CompanyInfo::ADRESSE
                );

                $telephoneEntete = $this->e(
                    $telephoneMagasin !== ''
                        ? $telephoneMagasin
                        : CompanyInfo::TELEPHONE
                );

                $email = $this->e(CompanyInfo::EMAIL);
                $site = $this->e(CompanyInfo::SITE);

                $ifuPdf = $this->e($this->ifu);
                $rccmPdf = $this->e(CompanyInfo::RCCM);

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
   HEADER FIXE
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

.header-table td {
    vertical-align: middle;
}

.header-logo {
    width: 75px;
}

.header-logo img {
    max-height: 52px;
    max-width: 70px;
}

.company-name {
    font-size: 16px;
    font-weight: bold;
    color: #172033;
}

.store-name {
    display: inline-block;
    margin-left: 12px;
    font-size: 11px;
    font-weight: 600;
    color: #142f58;
    vertical-align: middle;
}

.company-slogan {
    font-size: 9px;
    color: #667085;
    margin-top: 4px;
}

.company-contact {
    width: 32%;
    text-align: right;
    font-size: 8px;
    color: #667085;
    line-height: 1.45;
    vertical-align: middle;
}

/* =====================================================
   FOOTER FIXE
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
    line-height: 1.45;
}

.footer-left {
    width: 38%;
    text-align: left;
}

.footer-center {
    width: 30%;
    text-align: center;
    font-weight: bold;
}

.footer-right {
    width: 32%;
    text-align: left;
    padding-left: 8px;
}

/* =====================================================
   TITRE
   ===================================================== */

.title {
    font-size: 20px;
    font-weight: bold;
    margin-bottom: 5px;
    color: #172033;
}

.subtitle {
    color: #64748b;
    margin-bottom: 18px;
}

/* =====================================================
   INFORMATIONS
   ===================================================== */

.info {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 20px;
}

.info td {
    padding: 5px 0;
    vertical-align: top;
}

.label {
    color: #64748b;
    width: 120px;
}

/* =====================================================
   TABLEAU DES PRODUITS
   ===================================================== */

table.items {
    width: 100%;
    border-collapse: collapse;
    margin-top: 12px;
}

table.items thead {
    display: table-header-group;
}

table.items tr {
    page-break-inside: avoid;
}

table.items th {
    background: #172033;
    color: #FFFFFF;
    font-weight: bold;
    padding: 8px;
    text-align: left;
}

table.items td {
    border-bottom: 1px solid #D0D5DD;
    padding: 8px;
}

.muted {
    color: #64748b;
    font-size: 8px;
}

/* =====================================================
   TOTAL
   ===================================================== */

.total-box {
    margin-top: 18px;
    width: 260px;
    margin-left: auto;
    border-top: 2px solid #172033;
    padding-top: 10px;
}

.total-label {
    font-weight: bold;
    font-size: 12px;
}

.total-value {
    font-weight: bold;
    font-size: 17px;
    text-align: right;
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

<div class="title">
    Rapport d'achat
</div>

<div class="subtitle">
    Bon d'approvisionnement enregistré
</div>

<table class="info">
    <tr>
        <td class="label">Fournisseur</td>
        <td><strong>{$this->e($achat->getFournisseur())}</strong></td>

        <td class="label">Date</td>
        <td>{$date->format('d/m/Y H:i')}</td>
    </tr>

    <tr>
        <td class="label">Magasin</td>
        <td>{$this->e($magasin->getNom())}</td>

        <td class="label">Référence</td>
        <td>{$this->e((string) $achat->getId())}</td>
    </tr>
</table>

<table class="items">
    <thead>
        <tr>
            <th>Produit</th>
            <th>Équivalence</th>
            <th>Quantité</th>
            <th>Prix unitaire</th>
            <th>Sous-total</th>
        </tr>
    </thead>

    <tbody>
        {$lignesHtml}
    </tbody>
</table>

<div class="total-box">
    <table width="100%">
        <tr>
            <td class="total-label">
                TOTAL
            </td>

            <td class="total-value">
                {$total} F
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

            <!-- IDENTITÉ ENTREPRISE -->

            <td class="footer-left">
                {$nomSociete}<br>
                Comptoir Mondial de Distribution et de Services
            </td>

            <!-- IDENTIFIANTS LÉGAUX -->

            <td class="footer-center">
                IFU : {$ifuPdf}<br>
                RCCM : {$rccmPdf}
            </td>

            <!-- DATE DE GÉNÉRATION -->

            <td class="footer-right">
                Rapport généré le {$dateGeneration}
            </td>

        </tr>

    </table>

</div>

</body>
</html>
HTML;

       $options = new Options();

$options->set('isRemoteEnabled', true);
$options->set('isHtml5ParserEnabled', true);
$options->set('defaultFont', 'DejaVu Sans');

$dompdf = new Dompdf($options);

$dompdf->loadHtml($html, 'UTF-8');

$dompdf->setPaper(
    'A4',
    'portrait'
);

$dompdf->render();

/*
 * Pagination automatique.
 */

$canvas = $dompdf->getCanvas();

$font = $dompdf
    ->getFontMetrics()
    ->getFont('DejaVu Sans', 'normal');

$canvas->page_text(
    $canvas->get_width() - 80,
    $canvas->get_height() - 28,
    'Page {PAGE_NUM} / {PAGE_COUNT}',
    $font,
    8,
    [0.40, 0.44, 0.50]
);

        return new Response(
            $dompdf->output(),
            200,
            [
                'Content-Type' =>
                    'application/pdf',

                'Content-Disposition' =>
                    sprintf(
                        'attachment; filename="achat-%s.pdf"',
                        $date->format(
                            'Y-m-d-His'
                        )
                    ),
            ]
        );
    }

    /**
     * Construit la requête de l'historique.
     */
    private function creerQueryHistorique(
        ?\DateTimeImmutable $startDate,
        ?\DateTimeImmutable $endDate
    ): QueryBuilder {
        $qb = $this->achats
            ->createQueryBuilder('a');

        if ($startDate !== null) {
            $qb
                ->andWhere(
                    'a.date >= :startDate'
                )
                ->setParameter(
                    'startDate',
                    $startDate
                );
        }

        if ($endDate !== null) {
            $qb
                ->andWhere(
                    'a.date <= :endDate'
                )
                ->setParameter(
                    'endDate',
                    $endDate
                );
        }

        $qb->orderBy(
            'a.date',
            'DESC'
        );

        return $qb;
    }

    private function verifierAcces(
        User $user
    ): void {
        $estAdmin = in_array(
            'ROLE_ADMIN',
            $user->getRoles(),
            true
        );

        $estGerantCentral =
            in_array(
                'ROLE_GERANT',
                $user->getRoles(),
                true
            )
            && $user->getMagasin()?->getType()
                === TypeMagasin::CENTRAL;

        if (
            !$estAdmin
            && !$estGerantCentral
        ) {
            throw $this->createAccessDeniedException(
                'Accès réservé à l’administrateur et au gérant du magasin central.'
            );
        }
    }

    private function findOrFail(
        string $id
    ): Achat {
        $achat = $this->achats->find($id);

        if (!$achat) {
            throw $this->createNotFoundException(
                'Achat introuvable.'
            );
        }

        return $achat;
    }

    private function toArrayResume(
        Achat $achat
    ): array {
        return [
            'id' =>
                (string) $achat->getId(),

            'fournisseur' =>
                $achat->getFournisseur(),

            'montantTotal' =>
                $achat->getMontantTotal(),

            'date' =>
                $achat->getDate()->format(
                    DATE_ATOM
                ),

            'nombreLignes' =>
                count(
                    $achat
                        ->getLignes()
                ),
        ];
    }

    private function toArray(
        Achat $achat
    ): array {
        return [
            'id' =>
                (string) $achat->getId(),

            'fournisseur' =>
                $achat->getFournisseur(),

            'montantTotal' =>
                $achat->getMontantTotal(),

            'date' =>
                $achat->getDate()->format(
                    DATE_ATOM
                ),

            'magasin' => [
                'id' =>
                    (string) $achat
                        ->getMagasin()
                        ->getId(),

                'nom' =>
                    $achat
                        ->getMagasin()
                        ->getNom(),
            ],

            'lignes' =>
                array_map(
                    function ($ligne): array {
                        $produit =
                            $ligne->getProduit();

                        $uniteEquivalence =
                            sprintf(
                                '%s %s/%s',
                                $produit
                                    ->getEquivalence(),

                                $produit
                                    ->getUniteDetail(),

                                $produit
                                    ->getUniteGros()
                            );

                        return [
                            'id' =>
                                (string) $ligne
                                    ->getId(),

                            'produit' => [
                                'id' =>
                                    (string) $produit
                                        ->getId(),

                                'nom' =>
                                    $produit
                                        ->getNom(),

                                'categorie' =>
                                    $produit
                                        ->getCategorie(),

                                'equivalence' =>
                                    $produit
                                        ->getEquivalence(),

                                'uniteDetail' =>
                                    $produit
                                        ->getUniteDetail(),

                                'uniteGros' =>
                                    $produit
                                        ->getUniteGros(),

                                'uniteEquivalence' =>
                                    $uniteEquivalence,
                            ],

                            'quantite' =>
                                $ligne
                                    ->getQuantite(),

                            'prixUnitaire' =>
                                $ligne
                                    ->getPrixUnitaire(),
                        ];
                    },
                    $achat
                        ->getLignes()
                        ->toArray()
                ),
        ];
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

    private function formaterMontant(
        string $montant
    ): string {
        return number_format(
            (float) $montant,
            0,
            ',',
            ' '
        );
    }
}
