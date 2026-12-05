<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Achat;
use App\Entity\LigneAchat;
use App\Entity\Magasin;
use App\Entity\Produit;
use App\Entity\User;
use App\Enum\TypeMouvementStock;
use Doctrine\ORM\EntityManagerInterface;

class AchatService
{
    public function __construct(
        private readonly EntityManagerInterface $em,
        private readonly StockService $stockService,
    ) {
    }

    /**
     * @param array<array{produitId: string, quantite: string, prixUnitaire: string}> $lignes
     */
    public function creer(Magasin $magasin, User $user, string $fournisseur, array $lignes): Achat
    {
        if (empty($lignes)) {
            throw new \DomainException('Un achat doit contenir au moins une ligne.');
        }

        $achat = new Achat();
        $achat->setMagasin($magasin);
        $achat->setFournisseur($fournisseur);
        // On suppose que l'entité Achat a un setter pour l'utilisateur qui reçoit la marchandise,
        // sinon tu peux l'enlever si tu n'as pas prévu ce champ.
        // $achat->setUser($user);

        $total = '0.00';

        foreach ($lignes as $ligneData) {
            $produit = $this->em->getRepository(Produit::class)->find($ligneData['produitId'] ?? '');
            if (!$produit) {
                throw new \DomainException(sprintf('Produit "%s" introuvable.', $ligneData['produitId'] ?? '?'));
            }

            $quantite = (string) $ligneData['quantite'];
            $prixUnitaire = (string) $ligneData['prixUnitaire'];

            // ON INCÉMENTE LE STOCK
            $this->stockService->incrementer(
                $produit,
                $magasin,
                $quantite,
                TypeMouvementStock::ENTREE,
                'achat_fournisseur',
                $achat->getId(),
            );

            $ligne = new LigneAchat();
            $ligne->setProduit($produit);
            $ligne->setQuantite($quantite);
            $ligne->setPrixUnitaire($prixUnitaire);
            $achat->addLigne($ligne);
            $produit->setPrixAchat($prixUnitaire);


            $total = bcadd($total, bcmul($quantite, $prixUnitaire, 2), 2);
        }

        $achat->setMontantTotal($total);

        $this->em->persist($achat);
        $this->em->flush();

        return $achat;
    }
}
