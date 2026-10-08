<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Magasin;
use App\Entity\MouvementStock;
use App\Entity\Produit;
use App\Entity\Stock;
use App\Enum\TypeMouvementStock;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\Uid\Uuid;

/**
 * Point d'entree unique pour toute modification de stock : garantit qu'un
 * MouvementStock est trace a chaque changement, et centralise la regle
 * "jamais de stock negatif".
 *
 * Utilise bcmath (chaines de caracteres) plutot que des float, car les
 * quantites/prix sont stockes en decimal string dans les entites.
 */
class StockService
{
    public function __construct(private readonly EntityManagerInterface $em)
    {
    }

    public function decrementer(
        Produit $produit,
        Magasin $magasin,
        string $quantite,
        TypeMouvementStock $type,
        ?string $referenceType = null,
        ?Uuid $referenceId = null,
    ): void {
        $stock = $this->getOuCreerStock($produit, $magasin);

        if (bccomp($stock->getQuantite(), $quantite, 3) < 0) {
            throw new \DomainException(sprintf(
                'Stock insuffisant pour "%s" au magasin "%s" (disponible : %s, demandé : %s).',
                $produit->getCategorie(),
                $magasin->getNom(),
                $stock->getQuantite(),
                $quantite
            ));
        }

        $stock->setQuantite(bcsub($stock->getQuantite(), $quantite, 3));
        $this->tracerMouvement($produit, $magasin, $type, $quantite, $referenceType, $referenceId);
    }

    public function incrementer(
        Produit $produit,
        Magasin $magasin,
        string $quantite,
        TypeMouvementStock $type,
        ?string $referenceType = null,
        ?Uuid $referenceId = null,
    ): void {
        $stock = $this->getOuCreerStock($produit, $magasin);
        $stock->setQuantite(bcadd($stock->getQuantite(), $quantite, 3));
        $this->tracerMouvement($produit, $magasin, $type, $quantite, $referenceType, $referenceId);
    }

    private function getOuCreerStock(Produit $produit, Magasin $magasin): Stock
    {
        $stock = $this->em->getRepository(Stock::class)->findOneBy([
            'produit' => $produit,
            'magasin' => $magasin,
        ]);

        if (!$stock) {
            $stock = new Stock();
            $stock->setProduit($produit);
            $stock->setMagasin($magasin);
            $this->em->persist($stock);
        }

        return $stock;
    }

    private function tracerMouvement(
        Produit $produit,
        Magasin $magasin,
        TypeMouvementStock $type,
        string $quantite,
        ?string $referenceType,
        ?Uuid $referenceId,
    ): void {
        $mouvement = new MouvementStock();
        $mouvement->setProduit($produit);
        $mouvement->setMagasin($magasin);
        $mouvement->setType($type);
        $mouvement->setQuantite($quantite);
        $mouvement->setReferenceType($referenceType);
        $mouvement->setReferenceId($referenceId);

        $this->em->persist($mouvement);
    }

        public function aSuffisamment(Produit $produit, Magasin $magasin, string $quantite): bool
    {
        $stock = $this->em->getRepository(Stock::class)->findOneBy([
            'produit' => $produit,
            'magasin' => $magasin,
        ]);

        $disponible = $stock?->getQuantite() ?? '0';

        return bccomp($disponible, $quantite, 3) >= 0;
    }
}
