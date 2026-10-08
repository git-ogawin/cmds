<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Enum\StatutVente;
use App\Enum\TypeVente;
use App\Enum\CompanyInfo;
use App\Repository\MagasinRepository;
use App\Repository\PerteRepository;
use App\Repository\VenteRepository;
use App\Service\VenteService;
use Dompdf\Dompdf;
use Dompdf\Options;
use PhpOffice\PhpSpreadsheet\Chart\Chart;
use PhpOffice\PhpSpreadsheet\Chart\DataSeries;
use PhpOffice\PhpSpreadsheet\Chart\DataSeriesValues;
use PhpOffice\PhpSpreadsheet\Chart\Legend as ChartLegend;
use PhpOffice\PhpSpreadsheet\Chart\PlotArea;
use PhpOffice\PhpSpreadsheet\Chart\Title as ChartTitle;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\Drawing;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/dashboard/export')]
class RapportExportController extends AbstractController
{
    public function __construct(
        private readonly VenteRepository $ventes,
        private readonly MagasinRepository $magasins,
        private readonly PerteRepository $pertes, // AJOUT DU REPOSITORY DES PERTES
        private readonly VenteService $venteService,
        private readonly string $cheminLogo,
    ) {
    }

    // =========================================================================
    // EXPORT RAPPORT GLOBAL EXCEL
    // =========================================================================

    #[Route('/excel', name: 'api_dashboard_export_excel', methods: ['GET'])]
    public function excel(Request $request): Response
    {
        $this->verifierAcces();

        [$debut, $fin, $lignes] = $this->preparerDonnees($request);

        if ($debut === false) {
            return $this->json([
                'error' => true,
                'message' => 'Format de date invalide.',
            ], 400);
        }

        $spreadsheet = new Spreadsheet();

        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Rapport');

        $this->configurerFeuilleExcel($sheet);

        // ---------------------------------------------------------------------
        // EN-TÊTE
        // ---------------------------------------------------------------------

        $this->ajouterEnteteExcel(
            $sheet,
            'RAPPORT COMMERCIAL',
            $debut,
            $fin
        );

        // ---------------------------------------------------------------------
        // TABLEAU
        // ---------------------------------------------------------------------

        $ligneEntete = 7;

        // AJOUT DE LA COLONNE "PERTES" (F)
        $sheet->fromArray(
            ['Magasin', 'CA détail', 'CA gros', 'CA total', 'Marge', 'Pertes', 'Ventes'],
            null,
            "A{$ligneEntete}"
        );

        $this->styliserEnteteExcel(
            $sheet,
            "A{$ligneEntete}:G{$ligneEntete}" // Étendu à G
        );

        $ligne = $ligneEntete + 1;

        $totalDetail = 0.0;
        $totalGros = 0.0;
        $totalCA = 0.0;
        $totalMarge = 0.0;
        $totalPertes = 0.0; // AJOUT
        $totalVentes = 0;

        foreach ($lignes as $data) {
            $sheet->fromArray(
                [
                    $data['nom'],
                    $data['detail'],
                    $data['gros'],
                    $data['total'],
                    $data['marge'],
                    $data['pertes'], // AJOUT
                    $data['nombre'],
                ],
                null,
                "A{$ligne}"
            );

            $totalDetail += $data['detail'];
            $totalGros += $data['gros'];
            $totalCA += $data['total'];
            $totalMarge += $data['marge'];
            $totalPertes += $data['pertes']; // AJOUT
            $totalVentes += $data['nombre'];

            $ligne++;
        }

        // Ligne TOTAL
        $sheet->fromArray(
            [
                'TOTAL',
                $totalDetail,
                $totalGros,
                $totalCA,
                $totalMarge,
                $totalPertes, // AJOUT
                $totalVentes,
            ],
            null,
            "A{$ligne}"
        );

        $this->styliserLigneTotalExcel(
            $sheet,
            "A{$ligne}:G{$ligne}" // Étendu à G
        );

        // Format monétaire (B à F)
        if ($ligne > $ligneEntete) {
            $sheet
                ->getStyle("B" . ($ligneEntete + 1) . ":F{$ligne}")
                ->getNumberFormat()
                ->setFormatCode('#,##0 "F CFA"');
        }

        // Largeurs
        $sheet->getColumnDimension('A')->setWidth(28);
        $sheet->getColumnDimension('B')->setWidth(18);
        $sheet->getColumnDimension('C')->setWidth(18);
        $sheet->getColumnDimension('D')->setWidth(18);
        $sheet->getColumnDimension('E')->setWidth(18);
        $sheet->getColumnDimension('F')->setWidth(18); // Pertes
        $sheet->getColumnDimension('G')->setWidth(14); // Ventes

        // Bordures
        if ($ligne > $ligneEntete) {
            $sheet
                ->getStyle("A{$ligneEntete}:G{$ligne}")
                ->getBorders()
                ->getAllBorders()
                ->setBorderStyle(Border::BORDER_THIN);
        }

        // ---------------------------------------------------------------------
        // GRAPHIQUE
        // ---------------------------------------------------------------------

        $this->ajouterGraphiqueExcel(
            $sheet,
            $ligneEntete + 1,
            $ligne - 1
        );

        // ---------------------------------------------------------------------
        // FOOTER
        // ---------------------------------------------------------------------

        $this->ajouterFooterExcel($sheet);

        $writer = new Xlsx($spreadsheet);
        $writer->setIncludeCharts(true);

        $response = new StreamedResponse(
            function () use ($writer): void {
                $writer->save('php://output');
            }
        );

        $response->headers->set(
            'Content-Type',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );

        $response->headers->set(
            'Content-Disposition',
            sprintf(
                'attachment; filename="rapport-%s-%s.xlsx"',
                $debut->format('Y-m-d'),
                $fin->format('Y-m-d')
            )
        );

        return $response;
    }

    // =========================================================================
    // EXPORT RAPPORT GLOBAL PDF
    // =========================================================================

    #[Route('/pdf', name: 'api_dashboard_export_pdf', methods: ['GET'])]
    public function pdf(Request $request): Response
    {
        $this->verifierAcces();

        [$debut, $fin, $lignes] = $this->preparerDonnees($request);

        if ($debut === false) {
            return $this->json([
                'error' => true,
                'message' => 'Format de date invalide.',
            ], 400);
        }

        $html = $this->construireRapportPdf(
            'RAPPORT COMMERCIAL',
            $debut,
            $fin,
            $this->tableauLignesPdf($lignes),
            $this->genererGraphiquePdf($lignes)
        );

        return $this->genererPdf(
            $html,
            sprintf(
                'rapport-%s-%s.pdf',
                $debut->format('Y-m-d'),
                $fin->format('Y-m-d')
            )
        );
    }

    // =========================================================================
    // EXPORT VENTES EXCEL
    // =========================================================================

    #[Route('/ventes/excel', name: 'api_dashboard_export_ventes_excel', methods: ['GET'])]
    public function ventesExcel(Request $request): Response
    {
        $this->verifierAcces();

        [$debut, $fin, $ventes] = $this->preparerVentes($request);

        if ($debut === false) {
            return $this->json([
                'error' => true,
                'message' => 'Format de date invalide.',
            ], 400);
        }

        $spreadsheet = new Spreadsheet();

        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Ventes');

        $this->configurerFeuilleExcel($sheet);

        $this->ajouterEnteteExcel(
            $sheet,
            'RAPPORT DES VENTES',
            $debut,
            $fin
        );

        $ligneEntete = 7;

        $sheet->fromArray(
            ['Date', 'Numéro', 'Magasin', 'Type', 'Statut', 'Montant'],
            null,
            "A{$ligneEntete}"
        );

        $this->styliserEnteteExcel(
            $sheet,
            "A{$ligneEntete}:F{$ligneEntete}"
        );

        $ligne = $ligneEntete + 1;
        $total = 0.0;

        foreach ($ventes as $vente) {
            $montant = (float) $vente->getMontantTotal();
            $total += $montant;

            $sheet->fromArray(
                [
                    $vente->getDate()->format('d/m/Y H:i'),
                    $vente->getNumero(),
                    $vente->getMagasin()->getNom(),
                    $vente->getType()->value,
                    $vente->getStatut()->value,
                    $montant,
                ],
                null,
                "A{$ligne}"
            );

            $ligne++;
        }

        // Total
        $sheet->fromArray(
            ['', '', '', '', 'TOTAL', $total],
            null,
            "A{$ligne}"
        );

        $this->styliserLigneTotalExcel(
            $sheet,
            "A{$ligne}:F{$ligne}"
        );

        $sheet
            ->getStyle("F" . ($ligneEntete + 1) . ":F{$ligne}")
            ->getNumberFormat()
            ->setFormatCode('#,##0 "F CFA"');

        $sheet->getColumnDimension('A')->setWidth(22);
        $sheet->getColumnDimension('B')->setWidth(20);
        $sheet->getColumnDimension('C')->setWidth(28);
        $sheet->getColumnDimension('D')->setWidth(16);
        $sheet->getColumnDimension('E')->setWidth(18);
        $sheet->getColumnDimension('F')->setWidth(20);

        $sheet
            ->getStyle("A{$ligneEntete}:F{$ligne}")
            ->getBorders()
            ->getAllBorders()
            ->setBorderStyle(Border::BORDER_THIN);

        $this->ajouterFooterExcel($sheet);

        $writer = new Xlsx($spreadsheet);

        $response = new StreamedResponse(
            function () use ($writer): void {
                $writer->save('php://output');
            }
        );

        $response->headers->set(
            'Content-Type',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );

        $response->headers->set(
            'Content-Disposition',
            sprintf(
                'attachment; filename="ventes-%s-%s.xlsx"',
                $debut->format('Y-m-d'),
                $fin->format('Y-m-d')
            )
        );

        return $response;
    }

    // =========================================================================
    // EXPORT VENTES PDF
    // =========================================================================

    #[Route('/ventes/pdf', name: 'api_dashboard_export_ventes_pdf', methods: ['GET'])]
    public function ventesPdf(Request $request): Response
    {
        $this->verifierAcces();

        [$debut, $fin, $ventes] = $this->preparerVentes($request);

        if ($debut === false) {
            return $this->json([
                'error' => true,
                'message' => 'Format de date invalide.',
            ], 400);
        }

        $corps = '';

        $total = 0.0;

        foreach ($ventes as $vente) {
            $montant = (float) $vente->getMontantTotal();
            $total += $montant;

            $corps .= sprintf(
                '<tr>
                    <td>%s</td>
                    <td>%s</td>
                    <td>%s</td>
                    <td>%s</td>
                    <td>%s</td>
                    <td class="number">%s F CFA</td>
                </tr>',
                htmlspecialchars($vente->getDate()->format('d/m/Y H:i'), ENT_QUOTES, 'UTF-8'),
                htmlspecialchars($vente->getNumero(), ENT_QUOTES, 'UTF-8'),
                htmlspecialchars($vente->getMagasin()->getNom(), ENT_QUOTES, 'UTF-8'),
                htmlspecialchars($vente->getType()->value, ENT_QUOTES, 'UTF-8'),
                htmlspecialchars($vente->getStatut()->value, ENT_QUOTES, 'UTF-8'),
                number_format($montant, 0, ',', ' ')
            );
        }

        $tableau = sprintf(
            '<table class="data-table">
                <thead><tr>
                    <th>Date</th><th>Numéro</th><th>Magasin</th><th>Type</th><th>Statut</th><th class="number">Montant</th>
                </tr></thead>
                <tbody>%s</tbody>
                <tfoot><tr>
                    <td colspan="5" class="total-label">TOTAL</td>
                    <td class="number total-value">%s F CFA</td>
                </tr></tfoot>
            </table>',
            $corps,
            number_format($total, 0, ',', ' ')
        );

        $html = $this->construireRapportPdf(
            'RAPPORT DES VENTES',
            $debut,
            $fin,
            $tableau
        );

        return $this->genererPdf(
            $html,
            sprintf(
                'ventes-%s-%s.pdf',
                $debut->format('Y-m-d'),
                $fin->format('Y-m-d')
            )
        );
    }

    // =========================================================================
    // SÉCURITÉ
    // =========================================================================

    private function verifierAcces(): void
    {
        if (
            !$this->isGranted('ROLE_ADMIN')
            && !$this->isGranted('ROLE_COMPTABLE')
        ) {
            throw $this->createAccessDeniedException();
        }
    }

    // =========================================================================
    // DONNÉES RAPPORT GLOBAL (AVEC PERTES)
    // =========================================================================

    private function preparerDonnees(Request $request): array
    {
        [$debut, $fin] = $this->periode($request);

        if ($debut === false) {
            return [false, false, []];
        }

        $magasins = $this->magasins->findBy(
            ['actif' => true],
            ['nom' => 'ASC']
        );

        $lignes = [];

        foreach ($magasins as $magasin) {
            $ventes = $this->ventes
                ->createQueryBuilder('v')
                ->andWhere('v.magasin = :magasin')
                ->setParameter('magasin', $magasin->getId(), 'uuid')
                ->andWhere('v.date >= :debut')
                ->setParameter('debut', $debut)
                ->andWhere('v.date <= :fin')
                ->setParameter('fin', $fin)
                ->andWhere('v.statut = :livree')
                ->setParameter('livree', StatutVente::LIVREE)
                ->orderBy('v.date', 'ASC')
                ->getQuery()
                ->getResult();

            $detail = 0.0;
            $gros = 0.0;
            $marge = 0.0;
            $nombre = 0;

            foreach ($ventes as $vente) {
                $montant = (float) $vente->getMontantTotal();

                if ($vente->getType() === TypeVente::DETAIL) {
                    $detail += $montant;
                } else {
                    $gros += $montant;
                }

                $nombre++;

                foreach ($vente->getLignes() as $ligne) {
                    $quantite = (float) $ligne->getQuantite();
                    $prixUnitaire = (float) $ligne->getPrixUnitaire();

                    $quantiteGros = (float) $this->venteService
                        ->convertirEnUniteGros(
                            $ligne->getProduit(),
                            $ligne->getQuantite(),
                            $ligne->getType()
                        );

                    $prixAchat = (float) $ligne
                        ->getProduit()
                        ->getPrixAchat();

                    $marge += ($quantite * $prixUnitaire) - ($quantiteGros * $prixAchat);
                }
            }

            // --- RÉCUPÉRATION DES PERTES DU MAGASIN ---
            $pertesMagasin = $this->pertes
                ->createQueryBuilder('p')
                ->andWhere('p.magasin = :magasin')
                ->setParameter('magasin', $magasin->getId(), 'uuid')
                ->andWhere('p.date >= :debut')
                ->setParameter('debut', $debut)
                ->andWhere('p.date <= :fin')
                ->setParameter('fin', $fin)
                ->getQuery()
                ->getResult();

            $valeurPertes = 0.0;
            foreach ($pertesMagasin as $perte) {
                $valeurPertes += (float) bcmul($perte->getQuantite(), $perte->getProduit()->getPrixAchat(), 2);
            }

            $lignes[] = [
                'nom' => $magasin->getNom(),
                'detail' => $detail,
                'gros' => $gros,
                'total' => $detail + $gros,
                'marge' => $marge,
                'pertes' => $valeurPertes, // AJOUT
                'nombre' => $nombre,
            ];
        }

        return [$debut, $fin, $lignes];
    }

    // =========================================================================
    // DONNÉES VENTES
    // =========================================================================

    private function preparerVentes(Request $request): array
    {
        [$debut, $fin] = $this->periode($request);

        if ($debut === false) {
            return [false, false, []];
        }

        $qb = $this->ventes
            ->createQueryBuilder('v')
            ->andWhere('v.date >= :debut')
            ->setParameter('debut', $debut)
            ->andWhere('v.date <= :fin')
            ->setParameter('fin', $fin)
            ->orderBy('v.date', 'DESC');

        if ($magasinId = $request->query->get('magasinId')) {
            $qb
                ->andWhere('v.magasin = :magasinId')
                ->setParameter('magasinId', $magasinId, 'uuid');
        }

        return [
            $debut,
            $fin,
            $qb->getQuery()->getResult(),
        ];
    }

    // =========================================================================
    // PÉRIODE
    // =========================================================================

    private function periode(Request $request): array
    {
        try {
            $startDate = $request->query->get('startDate');
            $endDate = $request->query->get('endDate');

            $debut = $startDate
                ? new \DateTimeImmutable($startDate . ' 00:00:00')
                : new \DateTimeImmutable('first day of this month 00:00:00');

            $fin = $endDate
                ? new \DateTimeImmutable($endDate . ' 23:59:59')
                : new \DateTimeImmutable('today 23:59:59');
        } catch (\Throwable) {
            return [false, false];
        }

        if ($debut > $fin) {
            return [false, false];
        }

        return [$debut, $fin];
    }

    // =========================================================================
    // PDF : STRUCTURE
    // =========================================================================

    private function construireRapportPdf(
        string $titre,
        \DateTimeImmutable $debut,
        \DateTimeImmutable $fin,
        string $contenu,
        ?string $graphiqueBase64 = null,
    ): string {
        $logoHtml = $this->logoPdf();

        $graphiqueHtml = '';

        if ($graphiqueBase64 !== null) {
            $graphiqueHtml = sprintf(
                '<div class="chart-container">
                    <div class="section-title">Analyse du chiffre d\'affaires et marge par magasin</div>
                    <img src="data:image/png;base64,%s" class="chart" />
                </div>',
                $graphiqueBase64
            );
        }

        $nomSociete = htmlspecialchars(CompanyInfo::NOM, ENT_QUOTES, 'UTF-8');
        $slogan = htmlspecialchars(CompanyInfo::SLOGAN, ENT_QUOTES, 'UTF-8');
        $adresse = htmlspecialchars(CompanyInfo::ADRESSE, ENT_QUOTES, 'UTF-8');
        $telephone = htmlspecialchars(CompanyInfo::TELEPHONE, ENT_QUOTES, 'UTF-8');
        $email = htmlspecialchars(CompanyInfo::EMAIL, ENT_QUOTES, 'UTF-8');
        $site = htmlspecialchars(CompanyInfo::SITE, ENT_QUOTES, 'UTF-8');

        $periode = sprintf(
            'Du %s au %s',
            $debut->format('d/m/Y'),
            $fin->format('d/m/Y')
        );

        $dateGeneration = (new \DateTimeImmutable())
            ->format('d/m/Y à H:i');

        return <<<HTML
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <style>
        @page { margin: 115px 35px 80px 35px; }
        body { font-family: DejaVu Sans, sans-serif; font-size: 10px; color: #172033; margin: 0; }
        .header { position: fixed; top: -90px; left: 0; right: 0; height: 75px; border-bottom: 2px solid #172033; }
        .header-table { width: 100%; border-collapse: collapse; }
        .header-logo { width: 80px; vertical-align: middle; }
        .header-logo img { max-height: 52px; max-width: 75px; }
        .company-name { font-size: 17px; font-weight: bold; color: #172033; }
        .company-slogan { font-size: 9px; color: #667085; margin-top: 3px; }
        .company-contact { text-align: right; font-size: 8px; color: #667085; line-height: 1.45; }
        .footer { position: fixed; bottom: -55px; left: 0; right: 0; height: 40px; border-top: 1px solid #D0D5DD; font-size: 8px; color: #667085; }
        .footer-table { width: 100%; border-collapse: collapse; }
        .footer-left { text-align: left; }
        .footer-right { text-align: right; }
        .title-box { margin-bottom: 20px; }
        .title { font-size: 20px; font-weight: bold; color: #172033; margin-bottom: 5px; }
        .period { font-size: 10px; color: #667085; }
        .section-title { font-size: 12px; font-weight: bold; color: #172033; margin-bottom: 8px; }
        table { width: 100%; border-collapse: collapse; }
        .data-table { margin-top: 15px; }
        th { background: #172033; color: #ffffff; font-weight: bold; padding: 8px 6px; border: 1px solid #172033; text-align: left; }
        td { padding: 7px 6px; border: 1px solid #D0D5DD; }
        tbody tr:nth-child(even) { background: #F8FAFC; }
        .number { text-align: right; white-space: nowrap; }
        tfoot td { background: #EEF2F6; font-weight: bold; border-top: 2px solid #172033; }
        .total-label { text-align: right; }
        .total-value { color: #172033; }
        .chart-container { margin-top: 25px; page-break-inside: avoid; }
        .chart { display: block; width: 100%; max-width: 700px; height: auto; margin: 0 auto; }
        .empty { padding: 25px; text-align: center; color: #667085; border: 1px solid #D0D5DD; }
    </style>
</head>
<body>
    <div class="header">
        <table class="header-table">
            <tr>
                <td class="header-logo">{$logoHtml}</td>
                <td>
                    <div class="company-name">{$nomSociete}</div>
                    <div class="company-slogan">{$slogan}</div>
                </td>
                <td class="company-contact">
                    {$adresse}<br>{$telephone}<br>{$email}<br>{$site}
                </td>
            </tr>
        </table>
    </div>

    <div class="footer">
        <table class="footer-table">
            <tr>
                <td class="footer-left">{$nomSociete} — Comptoir Mondial de Distribution et de Services</td>
                <td class="footer-right">Rapport du {$dateGeneration} — Page <span class="page-number"></span></td>
            </tr>
        </table>
    </div>

    <div class="title-box">
        <div class="title">{$titre}</div>
        <div class="period">Période : {$periode}</div>
    </div>

    {$contenu}
    {$graphiqueHtml}
</body>
</html>
HTML;
    }

    // =========================================================================
    // PDF : TABLEAU RAPPORT GLOBAL (AVEC PERTES)
    // =========================================================================

    private function tableauLignesPdf(array $lignes): string
    {
        if (empty($lignes)) {
            return '<div class="empty">Aucune donnée disponible pour la période sélectionnée.</div>';
        }

        $corps = '';

        $totalDetail = 0.0;
        $totalGros = 0.0;
        $total = 0.0;
        $totalMarge = 0.0;
        $totalPertes = 0.0; // AJOUT
        $totalNombre = 0;

        foreach ($lignes as $ligne) {
            $totalDetail += $ligne['detail'];
            $totalGros += $ligne['gros'];
            $total += $ligne['total'];
            $totalMarge += $ligne['marge'];
            $totalPertes += $ligne['pertes']; // AJOUT
            $totalNombre += $ligne['nombre'];

            $corps .= sprintf(
                '<tr>
                    <td>%s</td>
                    <td class="number">%s F CFA</td>
                    <td class="number">%s F CFA</td>
                    <td class="number">%s F CFA</td>
                    <td class="number">%s F CFA</td>
                    <td class="number">%s F CFA</td> <!-- AJOUT -->
                    <td class="number">%d</td>
                </tr>',
                htmlspecialchars($ligne['nom'], ENT_QUOTES, 'UTF-8'),
                number_format($ligne['detail'], 0, ',', ' '),
                number_format($ligne['gros'], 0, ',', ' '),
                number_format($ligne['total'], 0, ',', ' '),
                number_format($ligne['marge'], 0, ',', ' '),
                number_format($ligne['pertes'], 0, ',', ' '), // AJOUT
                $ligne['nombre']
            );
        }

        return sprintf(
            '<table class="data-table">
                <thead><tr>
                    <th>Magasin</th>
                    <th class="number">CA détail</th>
                    <th class="number">CA gros</th>
                    <th class="number">CA total</th>
                    <th class="number">Marge</th>
                    <th class="number">Pertes</th> <!-- AJOUT -->
                    <th class="number">Ventes</th>
                </tr></thead>
                <tbody>%s</tbody>
                <tfoot><tr>
                    <td class="total-label">TOTAL</td>
                    <td class="number">%s F CFA</td>
                    <td class="number">%s F CFA</td>
                    <td class="number">%s F CFA</td>
                    <td class="number">%s F CFA</td>
                    <td class="number">%s F CFA</td> <!-- AJOUT -->
                    <td class="number">%d</td>
                </tr></tfoot>
            </table>',
            $corps,
            number_format($totalDetail, 0, ',', ' '),
            number_format($totalGros, 0, ',', ' '),
            number_format($total, 0, ',', ' '),
            number_format($totalMarge, 0, ',', ' '),
            number_format($totalPertes, 0, ',', ' '), // AJOUT
            $totalNombre
        );
    }

    // =========================================================================
    // PDF : GRAPHIQUE
    // =========================================================================

    private function genererGraphiquePdf(array $lignes): ?string
    {
        if (empty($lignes)) {
            return null;
        }

        if (!function_exists('imagecreatetruecolor')) {
            return null;
        }

        $largeur = 1100;
        $hauteur = 480;

        $margeGauche = 90;
        $margeDroite = 40;
        $margeHaut = 50;
        $margeBas = 100;

        $image = imagecreatetruecolor($largeur, $hauteur);

        imagealphablending($image, true);
        imagesavealpha($image, true);

        $blanc = imagecolorallocate($image, 255, 255, 255);
        $noir = imagecolorallocate($image, 23, 32, 51);
        $gris = imagecolorallocate($image, 102, 112, 133);
        $grisClair = imagecolorallocate($image, 226, 232, 240);
        $bleu = imagecolorallocate($image, 37, 99, 235);
        $vert = imagecolorallocate($image, 22, 163, 74);

        imagefill($image, 0, 0, $blanc);

        // TITRE
        imagestring($image, 5, $margeGauche, 15, 'Chiffre d\'affaires et marge par magasin', $noir);

        // MAXIMUM
        $max = 0.0;
        foreach ($lignes as $ligne) {
            $max = max($max, (float) $ligne['total'], (float) $ligne['marge']);
        }
        if ($max <= 0) $max = 1;

        $zoneLargeur = $largeur - $margeGauche - $margeDroite;
        $zoneHauteur = $hauteur - $margeHaut - $margeBas;

        // GRILLE
        $nombreGraduations = 5;
        for ($i = 0; $i <= $nombreGraduations; $i++) {
            $ratio = $i / $nombreGraduations;
            $y = (int) ($hauteur - $margeBas - ($ratio * $zoneHauteur));
            imageline($image, $margeGauche, $y, $largeur - $margeDroite, $y, $grisClair);
            $valeur = $max * $ratio;
            imagestring($image, 2, 10, $y - 7, $this->formatNombreCourt($valeur), $gris);
        }

        // Axes
        imageline($image, $margeGauche, $margeHaut, $margeGauche, $hauteur - $margeBas, $gris);
        imageline($image, $margeGauche, $hauteur - $margeBas, $largeur - $margeDroite, $hauteur - $margeBas, $gris);

        // BARRES
        $nombreMagasins = max(1, count($lignes));
        $espace = $zoneLargeur / $nombreMagasins;
        $largeurBarre = max(12, min(45, (int) ($espace * 0.25)));

        foreach (array_values($lignes) as $index => $ligne) {
            $centre = $margeGauche + ($index * $espace) + ($espace / 2);

            // CA
            $hauteurCa = ((float) $ligne['total'] / $max) * $zoneHauteur;
            $x1 = (int) ($centre - $largeurBarre - 4);
            $x2 = (int) ($centre - 4);
            $y1 = (int) ($hauteur - $margeBas - $hauteurCa);
            $y2 = $hauteur - $margeBas;
            imagefilledrectangle($image, $x1, $y1, $x2, $y2, $bleu);

            // Marge
            $hauteurMarge = ((float) $ligne['marge'] / $max) * $zoneHauteur;
            $mx1 = (int) ($centre + 4);
            $mx2 = (int) ($centre + $largeurBarre + 4);
            $my1 = (int) ($hauteur - $margeBas - $hauteurMarge);
            imagefilledrectangle($image, $mx1, $my1, $mx2, $y2, $vert);

            // Nom magasin
            $nom = mb_substr((string) $ligne['nom'], 0, 14);
            imagestring($image, 2, (int) ($centre - 35), $hauteur - $margeBas + 12, $nom, $gris);
        }

        // LÉGENDE
        $legendY = $hauteur - 30;
        imagefilledrectangle($image, $margeGauche, $legendY, $margeGauche + 16, $legendY + 12, $bleu);
        imagestring($image, 2, $margeGauche + 23, $legendY, 'CA total', $gris);

        $secondLegendX = $margeGauche + 120;
        imagefilledrectangle($image, $secondLegendX, $legendY, $secondLegendX + 16, $legendY + 12, $vert);
        imagestring($image, 2, $secondLegendX + 23, $legendY, 'Marge', $gris);

        // ENCODAGE
        ob_start();
        imagepng($image);
        $data = ob_get_clean();
        imagedestroy($image);

        if ($data === false) return null;

        return base64_encode($data);
    }

    // =========================================================================
    // PDF : LOGO
    // =========================================================================

    private function logoPdf(): string
    {
        if (!file_exists($this->cheminLogo)) return '';

        $extension = strtolower(pathinfo($this->cheminLogo, PATHINFO_EXTENSION));
        $mime = match ($extension) {
            'jpg', 'jpeg' => 'image/jpeg',
            'webp' => 'image/webp',
            default => 'image/png',
        };

        $contenu = file_get_contents($this->cheminLogo);
        if ($contenu === false) return '';

        return sprintf(
            '<img src="data:%s;base64,%s" />',
            $mime,
            base64_encode($contenu)
        );
    }

    // =========================================================================
    // PDF : GÉNÉRATION
    // =========================================================================

    private function genererPdf(string $html, string $filename): Response
    {
        $options = new Options();
        $options->set('isRemoteEnabled', true);
        $options->set('isHtml5ParserEnabled', true);
        $options->set('defaultFont', 'DejaVu Sans');

        $dompdf = new Dompdf($options);
        $dompdf->loadHtml($html, 'UTF-8');
        $dompdf->setPaper('A4', 'landscape');
        $dompdf->render();

        return new Response(
            $dompdf->output(),
            Response::HTTP_OK,
            [
                'Content-Type' => 'application/pdf',
                'Content-Disposition' => sprintf('attachment; filename="%s"', $filename),
            ]
        );
    }

    // =========================================================================
    // EXCEL : CONFIGURATION
    // =========================================================================

    private function configurerFeuilleExcel(Worksheet $sheet): void
    {
        $sheet->freezePane('A8');
        $sheet->getPageSetup()->setOrientation(\PhpOffice\PhpSpreadsheet\Worksheet\PageSetup::ORIENTATION_LANDSCAPE);
        $sheet->getPageSetup()->setPaperSize(\PhpOffice\PhpSpreadsheet\Worksheet\PageSetup::PAPERSIZE_A4);
        $sheet->getPageMargins()->setTop(0.5);
        $sheet->getPageMargins()->setBottom(0.5);
        $sheet->getPageMargins()->setLeft(0.4);
        $sheet->getPageMargins()->setRight(0.4);
        $sheet->setShowGridlines(false);
    }

    // =========================================================================
    // EXCEL : ENTÊTE
    // =========================================================================

    private function ajouterEnteteExcel(Worksheet $sheet, string $titre, \DateTimeImmutable $debut, \DateTimeImmutable $fin): void
    {
        $this->insererLogoExcel($sheet, 'A1');

        $sheet->mergeCells('B1:G1'); // Étendu à G
        $sheet->setCellValue('B1', CompanyInfo::NOM);
        $sheet->getStyle('B1')->applyFromArray(['font' => ['bold' => true, 'size' => 20]]);

        $sheet->mergeCells('B2:G2'); // Étendu à G
        $sheet->setCellValue('B2', CompanyInfo::SLOGAN);
        $sheet->getStyle('B2')->applyFromArray(['font' => ['italic' => true, 'size' => 10, 'color' => ['rgb' => '667085']]]);

        $sheet->mergeCells('B4:G4'); // Étendu à G
        $sheet->setCellValue('B4', $titre);
        $sheet->getStyle('B4')->applyFromArray(['font' => ['bold' => true, 'size' => 15, 'color' => ['rgb' => '172033']]]);

        $sheet->mergeCells('B5:G5'); // Étendu à G
        $sheet->setCellValue('B5', sprintf('Période : du %s au %s', $debut->format('d/m/Y'), $fin->format('d/m/Y')));
        $sheet->getStyle('B5')->applyFromArray(['font' => ['size' => 10, 'color' => ['rgb' => '667085']]]);

        $sheet->mergeCells('H1:K5');
        $sheet->setCellValue('H1', sprintf("%s\n%s\n%s\n%s", CompanyInfo::ADRESSE, CompanyInfo::TELEPHONE, CompanyInfo::EMAIL, CompanyInfo::SITE));
        $sheet->getStyle('H1')->applyFromArray([
            'font' => ['size' => 9, 'color' => ['rgb' => '667085']],
            'alignment' => ['horizontal' => Alignment::HORIZONTAL_RIGHT, 'vertical' => Alignment::VERTICAL_TOP, 'wrapText' => true],
        ]);
    }

    // =========================================================================
    // EXCEL : LOGO
    // =========================================================================

    private function insererLogoExcel(Worksheet $sheet, string $cellule): void
    {
        if (!file_exists($this->cheminLogo)) return;

        $drawing = new Drawing();
        $drawing->setPath($this->cheminLogo);
        $drawing->setHeight(55);
        $drawing->setCoordinates($cellule);
        $drawing->setWorksheet($sheet);
    }

    // =========================================================================
    // EXCEL : STYLE ENTÊTE TABLEAU
    // =========================================================================

    private function styliserEnteteExcel(Worksheet $sheet, string $range): void
    {
        $sheet->getStyle($range)->applyFromArray([
            'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '172033']],
            'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER, 'vertical' => Alignment::VERTICAL_CENTER],
            'borders' => ['allBorders' => ['borderStyle' => Border::BORDER_THIN, 'color' => ['rgb' => '172033']]],
        ]);

        $sheet->getRowDimension((int) preg_replace('/[^0-9]/', '', explode(':', $range)[0]))->setRowHeight(25);
    }

    // =========================================================================
    // EXCEL : STYLE TOTAL
    // =========================================================================

    private function styliserLigneTotalExcel(Worksheet $sheet, string $range): void
    {
        $sheet->getStyle($range)->applyFromArray([
            'font' => ['bold' => true, 'color' => ['rgb' => '172033']],
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'EEF2F6']],
            'borders' => ['top' => ['borderStyle' => Border::BORDER_MEDIUM, 'color' => ['rgb' => '172033']]],
        ]);
    }

    // =========================================================================
    // EXCEL : GRAPHIQUE
    // =========================================================================

    private function ajouterGraphiqueExcel(Worksheet $sheet, int $premiereLigne, int $derniereLigne): void
    {
        if ($derniereLigne < $premiereLigne) return;

        $nombre = $derniereLigne - $premiereLigne + 1;

        $categories = [
            new DataSeriesValues(DataSeriesValues::DATASERIES_TYPE_STRING, "'Rapport'!\$A\${$premiereLigne}:\$A\${$derniereLigne}", null, $nombre),
        ];

        $ca = [
            new DataSeriesValues(DataSeriesValues::DATASERIES_TYPE_NUMBER, "'Rapport'!\$D\${$premiereLigne}:\$D\${$derniereLigne}", null, $nombre),
        ];

        $marge = [
            new DataSeriesValues(DataSeriesValues::DATASERIES_TYPE_NUMBER, "'Rapport'!\$E\${$premiereLigne}:\$E\${$derniereLigne}", null, $nombre),
        ];

        $series = new DataSeries(
            DataSeries::TYPE_BARCHART,
            DataSeries::GROUPING_CLUSTERED,
            [0, 1],
            [
                new DataSeriesValues(DataSeriesValues::DATASERIES_TYPE_STRING, "'Rapport'!\$D\$7", null, 1),
                new DataSeriesValues(DataSeriesValues::DATASERIES_TYPE_STRING, "'Rapport'!\$E\$7", null, 1),
            ],
            $categories,
            [$ca, $marge]
        );

        $series->setPlotDirection(DataSeries::DIRECTION_COL);

        $plotArea = new PlotArea(null, [$series]);
        $legend = new ChartLegend(ChartLegend::POSITION_BOTTOM, null, false);
        $chart = new Chart('rapportMagasins', new ChartTitle('CA total et marge par magasin'), $legend, $plotArea);

        $chart->setTopLeftPosition('H7');
        $chart->setBottomRightPosition('P25');

        $sheet->addChart($chart);
    }

    // =========================================================================
    // EXCEL : FOOTER
    // =========================================================================

    private function ajouterFooterExcel(Worksheet $sheet): void
    {
        $sheet->getHeaderFooter()->setOddFooter('&L' . CompanyInfo::NOM . ' — Comptoir Mondial de Distribution et de Services&RPage &P / &N');
        $sheet->getHeaderFooter()->setEvenFooter('&L' . CompanyInfo::NOM . '&RPage &P / &N');
    }

    // =========================================================================
    // UTILITAIRE
    // =========================================================================

    private function formatNombreCourt(float $nombre): string
    {
        if ($nombre >= 1000000000) return number_format($nombre / 1000000000, 1, ',', ' ') . ' Md';
        if ($nombre >= 1000000) return number_format($nombre / 1000000, 1, ',', ' ') . ' M';
        if ($nombre >= 1000) return number_format($nombre / 1000, 1, ',', ' ') . ' k';
        return number_format($nombre, 0, ',', ' ');
    }
}
