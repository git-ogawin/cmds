<?php

declare(strict_types=1);

namespace App\Controller\Api;

use App\Enum\CompanyInfo;
use App\Entity\Stock;
use App\Repository\MagasinRepository;
use App\Repository\StockRepository;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/stock/export')]
final class StockExportController extends AbstractController
{
    public function __construct(
        private readonly StockRepository $stocks,
        private readonly MagasinRepository $magasins,
        private readonly string $cheminLogo,
    ) {
    }

    #[Route('/{magasinId}', name: 'api_stock_export_image', methods: ['GET'])]
    public function export(string $magasinId): Response
    {
        $this->denyAccessUnlessGranted('ROLE_GERANT');

        $magasin = $this->magasins->find($magasinId);

        if (!$magasin) {
            throw $this->createNotFoundException('Magasin introuvable.');
        }

        $this->denyAccessUnlessGranted('VIEW', $magasin);

        $stocks = $this->stocks
            ->createQueryBuilder('s')
            ->innerJoin('s.produit', 'p')
            ->andWhere('s.magasin = :magasin')
            ->setParameter('magasin', $magasin->getId(), 'uuid')
            ->orderBy('p.nom', 'ASC')
            ->addOrderBy('p.categorie', 'ASC')
            ->getQuery()
            ->getResult();

        $groupes = [];

        foreach ($stocks as $stock) {
            $produit = $stock->getProduit();
            $nom = trim((string) $produit->getNom());
            if ($nom === '') $nom = 'Produit sans nom';

            $categorie = trim((string) $produit->getCategorie());
            if ($categorie === '') $categorie = 'Sans catégorie';

            // Construction de la chaîne d'équivalence
            $uniteGros = $produit->getUniteGros() ?: 'Unité';
            $uniteDetail = $produit->getUniteDetail() ?: 'Unité';
            $equivalence = $produit->getEquivalence() ?: 1;
            $uniteEquivalence = sprintf("%s %s/%s", $equivalence, $uniteDetail,  $uniteGros);

            $quantite = (float) $stock->getQuantite();

            $statut = match (true) {
                $quantite <= 0 => 'Rupture',
                $quantite < 10 => 'Stock bas',
                default => 'En stock',
            };

            $prixDetail = $stock->getPrixVenteDetail() ?? $produit->getPrixVenteDetail();
            $prixGros = $stock->getPrixVenteGros() ?? $produit->getPrixVenteGros();

            $groupes[$nom][] = [
                'categorie' => $categorie,
                'uniteEquivalence' => $uniteEquivalence,
                'prixDetail' => $prixDetail,
                'prixGros' => $prixGros,
                'statut' => $statut,
            ];
        }

        // Récupération des infos du magasin avec fallback sur l'entreprise
        $magasinNom = $magasin->getNom();
        $magasinAdresse = $magasin->getAdresse() ?: CompanyInfo::ADRESSE;
        $magasinTel = $magasin->getTelephone() ?: CompanyInfo::TELEPHONE;

        if ($groupes === []) {
            $svg = $this->construireSvgVide($magasinNom, $magasinAdresse, $magasinTel);
            return $this->responseImage($svg, $magasinNom);
        }

        foreach ($groupes as &$lignes) {
            usort($lignes, static function (array $a, array $b): int {
                return strnatcasecmp($a['categorie'], $b['categorie']);
            });
        }
        unset($lignes);

        $svg = $this->construireSvg($magasinNom, $groupes, $magasinAdresse, $magasinTel);

        return $this->responseImage($svg, $magasinNom);
    }

    private function construireSvg(
        string $nomMagasin,
        array $groupes,
        string $adresseMagasin,
        string $telMagasin
    ): string {
        $largeur = 1400;
        $ligneHauteur = 52;
        $hauteurHeader = 300;
        $hauteurTitreTableau = 70;
        $hauteurFooter = 100;

        $nombreLignes = 0;
        foreach ($groupes as $lignes) {
            $nombreLignes += count($lignes);
        }

        $hauteurTableau = $hauteurTitreTableau + ($nombreLignes * $ligneHauteur);
        $hauteur = $hauteurHeader + $hauteurTableau + $hauteurFooter + 80;

        $svg = [];

        $svg[] = sprintf('<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">', $largeur, $hauteur, $largeur, $hauteur);
        $svg[] = sprintf('<rect width="%d" height="%d" fill="#FFFFFF"/>', $largeur, $hauteur);

        // HEADER
        $svg[] = '<rect x="0" y="0" width="1400" height="235" fill="#F8FAFC"/>';
        $svg[] = '<line x1="50" y1="235" x2="1350" y2="235" stroke="#172033" stroke-width="3"/>';

        $logoData = $this->logoSvg();
        if ($logoData !== null) {
            $svg[] = sprintf('<image href="%s" x="55" y="45" width="125" height="90" preserveAspectRatio="xMidYMid meet"/>', $logoData);
        }

        $svg[] = sprintf('<text x="205" y="75" font-family="DejaVu Sans, Arial, sans-serif" font-size="32" font-weight="700" fill="#172033">%s</text>', $this->escape(CompanyInfo::NOM));
        $svg[] = sprintf('<text x="205" y="110" font-family="DejaVu Sans, Arial, sans-serif" font-size="17" fill="#667085">%s</text>', $this->escape(CompanyInfo::SLOGAN));

        $svg[] = sprintf('<text x="1350" y="55" text-anchor="end" font-family="DejaVu Sans, Arial, sans-serif" font-size="16" fill="#667085">Magasin : %s</text>', $this->escape($nomMagasin));
        $svg[] = sprintf('<text x="1350" y="82" text-anchor="end" font-family="DejaVu Sans, Arial, sans-serif" font-size="14" fill="#667085">%s</text>', $this->escape($adresseMagasin));
        $svg[] = sprintf('<text x="1350" y="106" text-anchor="end" font-family="DejaVu Sans, Arial, sans-serif" font-size="14" fill="#667085">Tél : %s</text>', $this->escape($telMagasin));
        $svg[] = sprintf('<text x="1350" y="130" text-anchor="end" font-family="DejaVu Sans, Arial, sans-serif" font-size="14" fill="#667085">%s</text>', $this->escape(CompanyInfo::EMAIL));
        $svg[] = sprintf('<text x="1350" y="154" text-anchor="end" font-family="DejaVu Sans, Arial, sans-serif" font-size="14" fill="#667085">%s</text>', $this->escape(CompanyInfo::SITE));

        $svg[] = '<text x="55" y="210" font-family="DejaVu Sans, Arial, sans-serif" font-size="27" font-weight="700" fill="#172033">CATALOGUE DES PRODUITS</text>';

        // TABLEAU
        $tableX = 50;
        $tableY = 275;
        
        // Ajustement des largeurs des colonnes pour inclure l'équivalence
        $colProduit = 250;
        $colCategorie = 250;
        $colEquivalence = 220;
        $colPrixDetail = 190;
        $colPrixGros = 190;
        $colStatut = 200;

        $xProduit = $tableX;
        $xCategorie = $xProduit + $colProduit;
        $xEquivalence = $xCategorie + $colCategorie;
        $xPrixDetail = $xEquivalence + $colEquivalence;
        $xPrixGros = $xPrixDetail + $colPrixDetail;
        $xStatut = $xPrixGros + $colPrixGros;

        $totalWidth = $colProduit + $colCategorie + $colEquivalence + $colPrixDetail + $colPrixGros + $colStatut;

        $svg[] = sprintf('<rect x="%d" y="%d" width="%d" height="%d" fill="#172033"/>', $tableX, $tableY, $totalWidth, $hauteurTitreTableau);

        $this->ajouterTexteCellule($svg, 'PRODUIT', $xProduit, $tableY, $colProduit, $hauteurTitreTableau, '#FFFFFF', true);
        $this->ajouterTexteCellule($svg, 'CATÉGORIE', $xCategorie, $tableY, $colCategorie, $hauteurTitreTableau, '#FFFFFF', true);
        $this->ajouterTexteCellule($svg, 'NOMBRE/UNITÉ.', $xEquivalence, $tableY, $colEquivalence, $hauteurTitreTableau, '#FFFFFF', true);
        $this->ajouterTexteCellule($svg, 'PRIX DÉTAIL', $xPrixDetail, $tableY, $colPrixDetail, $hauteurTitreTableau, '#FFFFFF', true);
        $this->ajouterTexteCellule($svg, 'PRIX GROS', $xPrixGros, $tableY, $colPrixGros, $hauteurTitreTableau, '#FFFFFF', true);
        $this->ajouterTexteCellule($svg, 'STATUT', $xStatut, $tableY, $colStatut, $hauteurTitreTableau, '#FFFFFF', true);

        $y = $tableY + $hauteurTitreTableau;
        $indexProduit = 0;

        foreach ($groupes as $nomProduit => $lignes) {
            $nombreCategories = count($lignes);
            $hauteurProduit = $nombreCategories * $ligneHauteur;
            $fondProduit = $indexProduit % 2 === 0 ? '#F8FAFC' : '#EEF2F6';

            $svg[] = sprintf('<rect x="%d" y="%d" width="%d" height="%d" fill="%s" stroke="#D0D5DD" stroke-width="1"/>', $xProduit, $y, $colProduit, $hauteurProduit, $fondProduit);

            $centreProduitY = $y + ($hauteurProduit / 2) + 9;
            $svg[] = sprintf('<text x="%d" y="%s" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="22" font-weight="700" fill="#172033">%s</text>', $xProduit + ($colProduit / 2), $centreProduitY, $this->escape($nomProduit));

            foreach ($lignes as $indexCategorie => $ligne) {
                $ligneY = $y + ($indexCategorie * $ligneHauteur);

                $svg[] = sprintf('<rect x="%d" y="%d" width="%d" height="%d" fill="%s" stroke="#D0D5DD" stroke-width="1"/>', $xCategorie, $ligneY, $colCategorie, $ligneHauteur, $indexCategorie % 2 === 0 ? '#FFFFFF' : '#F8FAFC');
                $svg[] = sprintf('<rect x="%d" y="%d" width="%d" height="%d" fill="#FFFFFF" stroke="#D0D5DD" stroke-width="1"/>', $xEquivalence, $ligneY, $colEquivalence, $ligneHauteur);
                $svg[] = sprintf('<rect x="%d" y="%d" width="%d" height="%d" fill="#FFFFFF" stroke="#D0D5DD" stroke-width="1"/>', $xPrixDetail, $ligneY, $colPrixDetail, $ligneHauteur);
                $svg[] = sprintf('<rect x="%d" y="%d" width="%d" height="%d" fill="#FFFFFF" stroke="#D0D5DD" stroke-width="1"/>', $xPrixGros, $ligneY, $colPrixGros, $ligneHauteur);

                $couleurStatut = match ($ligne['statut']) {
                    'Rupture' => '#B42318',
                    'Stock bas' => '#B54708',
                    default => '#027A48',
                };

                $svg[] = sprintf('<rect x="%d" y="%d" width="%d" height="%d" fill="#FFFFFF" stroke="#D0D5DD" stroke-width="1"/>', $xStatut, $ligneY, $colStatut, $ligneHauteur);

                $this->ajouterTexteCellule($svg, $ligne['categorie'], $xCategorie, $ligneY, $colCategorie, $ligneHauteur, '#172033', false);
                $this->ajouterTexteCellule($svg, $ligne['uniteEquivalence'], $xEquivalence, $ligneY, $colEquivalence, $ligneHauteur, '#667085', false); // Affichage de l'équivalence
                $this->ajouterTexteCellule($svg, $this->formatPrix($ligne['prixDetail']), $xPrixDetail, $ligneY, $colPrixDetail, $ligneHauteur, '#172033', false);
                $this->ajouterTexteCellule($svg, $this->formatPrix($ligne['prixGros']), $xPrixGros, $ligneY, $colPrixGros, $ligneHauteur, '#172033', false);

                $svg[] = sprintf('<rect x="%d" y="%d" width="%d" height="%d" fill="%s" fill-opacity="0.08"/>', $xStatut + 25, $ligneY + 10, $colStatut - 50, $ligneHauteur - 20, $couleurStatut);
                $svg[] = sprintf('<text x="%d" y="%d" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="15" font-weight="700" fill="%s">%s</text>', $xStatut + ($colStatut / 2), $ligneY + 32, $couleurStatut, $this->escape($ligne['statut']));
            }

            $y += $hauteurProduit;
            $indexProduit++;
        }

        // FOOTER
        $footerY = $y + 55;
        $svg[] = sprintf('<line x1="50" y1="%d" x2="1350" y2="%d" stroke="#D0D5DD" stroke-width="1"/>', $footerY, $footerY);

        $dateGeneration = (new \DateTimeImmutable())->setTimezone(new \DateTimeZone('Africa/Porto-Novo'))->format('d/m/Y à H:i');

        $svg[] = sprintf('<text x="50" y="%d" font-family="DejaVu Sans, Arial, sans-serif" font-size="13" fill="#667085">%s — Comptoir Mondial de Distribution et de Services</text>', $footerY + 35, $this->escape(CompanyInfo::NOM));
        $svg[] = sprintf('<text x="1350" y="%d" text-anchor="end" font-family="DejaVu Sans, Arial, sans-serif" font-size="13" fill="#667085">Catalogue du %s</text>', $footerY + 35, $this->escape($dateGeneration));
        
        // IFU + RCCM
        $svg[] = sprintf(
            '<text x="700" y="%d" text-anchor="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="12" fill="#98A2B3">IFU : %s - RCCM : %s</text>',
            $footerY + 62,
            $this->escape(CompanyInfo::IFU),
            $this->escape(CompanyInfo::RCCM)
        );

        $svg[] = '</svg>';

        return implode("\n", $svg);
    }

    private function ajouterTexteCellule(array &$svg, string $texte, int|float $x, int|float $y, int|float $largeur, int|float $hauteur, string $couleur, bool $entete): void
    {
        $fontSize = $entete ? 15 : 16;
        $fontWeight = $entete ? 700 : 500;

        $svg[] = sprintf(
            '<text x="%d" y="%d" text-anchor="middle" dominant-baseline="middle" font-family="DejaVu Sans, Arial, sans-serif" font-size="%d" font-weight="%d" fill="%s">%s</text>',
            $x + ($largeur / 2),
            $y + ($hauteur / 2),
            $fontSize,
            $fontWeight,
            $couleur,
            $this->escape($texte)
        );
    }

    private function logoSvg(): ?string
    {
        if (!file_exists($this->cheminLogo)) return null;
        $contenu = file_get_contents($this->cheminLogo);
        if ($contenu === false) return null;

        $extension = strtolower(pathinfo($this->cheminLogo, PATHINFO_EXTENSION));
        $mime = match ($extension) {
            'jpg', 'jpeg' => 'image/jpeg',
            'webp' => 'image/webp',
            'svg' => 'image/svg+xml',
            default => 'image/png',
        };

        return sprintf('data:%s;base64,%s', $mime, base64_encode($contenu));
    }

    private function formatPrix(mixed $prix): string
    {
        if ($prix === null || $prix === '' || !is_numeric($prix)) return 'Non défini';
        return number_format((float) $prix, 0, ',', ' ') . ' F';
    }

    private function escape(string $value): string
    {
        return htmlspecialchars($value, ENT_QUOTES | ENT_XML1, 'UTF-8');
    }

    private function responseImage(string $svg, string $nomMagasin): Response
    {
        $nom = preg_replace('/[^a-zA-Z0-9_-]+/', '-', strtolower(trim($nomMagasin)));
        $nom = trim((string) $nom, '-');
        if ($nom === '') $nom = 'magasin';

        return new Response($svg, Response::HTTP_OK, [
            'Content-Type' => 'image/svg+xml; charset=UTF-8',
            'Content-Disposition' => sprintf('attachment; filename="stock-%s.svg"', $nom),
            'Cache-Control' => 'no-store, no-cache, must-revalidate',
        ]);
    }

    private function construireSvgVide(string $nomMagasin, string $adresseMagasin, string $telMagasin): string
    {
        $logoData = $this->logoSvg();

        $svg = [
            '<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="800" viewBox="0 0 1400 800">',
            '<rect width="1400" height="800" fill="#FFFFFF"/>',
            '<rect x="0" y="0" width="1400" height="235" fill="#F8FAFC"/>',
            '<line x1="50" y1="235" x2="1350" y2="235" stroke="#172033" stroke-width="3"/>',
        ];

        if ($logoData !== null) {
            $svg[] = sprintf('<image href="%s" x="55" y="45" width="125" height="90" preserveAspectRatio="xMidYMid meet"/>', $logoData);
        }

        $svg[] = sprintf('<text x="205" y="75" font-family="DejaVu Sans, Arial" font-size="32" font-weight="700" fill="#172033">%s</text>', $this->escape(CompanyInfo::NOM));
        $svg[] = sprintf('<text x="205" y="110" font-family="DejaVu Sans, Arial" font-size="17" fill="#667085">%s</text>', $this->escape(CompanyInfo::SLOGAN));
        $svg[] = sprintf('<text x="1350" y="55" text-anchor="end" font-family="DejaVu Sans, Arial" font-size="16" fill="#667085">Magasin : %s</text>', $this->escape($nomMagasin));
        $svg[] = sprintf('<text x="1350" y="82" text-anchor="end" font-family="DejaVu Sans, Arial" font-size="14" fill="#667085">%s</text>', $this->escape($adresseMagasin));
        $svg[] = sprintf('<text x="1350" y="106" text-anchor="end" font-family="DejaVu Sans, Arial" font-size="14" fill="#667085">Tél : %s</text>', $this->escape($telMagasin));
        
        $svg[] = '<text x="700" y="390" text-anchor="middle" font-family="DejaVu Sans, Arial" font-size="26" font-weight="700" fill="#172033">Aucun stock enregistré</text>';
        $svg[] = sprintf('<text x="700" y="430" text-anchor="middle" font-family="DejaVu Sans, Arial" font-size="17" fill="#667085">Magasin : %s</text>', $this->escape($nomMagasin));

        $svg[] = '<line x1="50" y1="700" x2="1350" y2="700" stroke="#D0D5DD" stroke-width="1"/>';
        $svg[] = sprintf('<text x="50" y="740" font-family="DejaVu Sans, Arial" font-size="13" fill="#667085">%s — Comptoir Mondial de Distribution et de Services</text>', $this->escape(CompanyInfo::NOM));
        $svg[] = sprintf(
            '<text x="700" y="740" text-anchor="middle" font-family="DejaVu Sans, Arial" font-size="12" fill="#98A2B3">IFU : %s - RCCM : %s</text>',
            $this->escape(CompanyInfo::IFU),
            $this->escape(CompanyInfo::RCCM)
        );

        $svg[] = '</svg>';

        return implode("\n", $svg);
    }
}