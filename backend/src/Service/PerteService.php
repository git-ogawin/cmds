<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Magasin;
use App\Entity\Perte;
use App\Entity\Produit;
use App\Entity\User;
use App\Enum\CausePerte;
use App\Enum\TypeMouvementStock;
use Doctrine\ORM\EntityManagerInterface;

final class PerteService
{
    public function __construct(
        private readonly EntityManagerInterface $em,
        private readonly StockService $stockService,
    ) {}

    public function declarer(
        Magasin $magasin,
        Produit $produit,
        string $quantite,
        CausePerte $cause,
        ?string $commentaire,
        User $declarant,
    ): Perte {
        $quantite = trim($quantite);

        if ($quantite === '' || !is_numeric($quantite) || bccomp($quantite, '0', 3) <= 0) {
            throw new \DomainException('La quantité déclarée doit être supérieure à zéro.');
        }

        $commentaire = $commentaire !== null ? trim($commentaire) : null;
        if ($commentaire === '') $commentaire = null;

        return $this->em->wrapInTransaction(function () use ($magasin, $produit, $quantite, $cause, $commentaire, $declarant): Perte {
            $perte = new Perte();
            $perte->setMagasin($magasin)
                ->setProduit($produit)
                ->setQuantite($quantite)
                ->setCause($cause)
                ->setCommentaire($commentaire)
                ->setDeclarePar($declarant)
                ->setPrixAchatUnitaire($produit->getPrixAchat());

            $this->stockService->decrementer(
                $produit,
                $magasin,
                $quantite,
                TypeMouvementStock::PERTE,
                'perte',
                $perte->getId()
            );

            $this->em->persist($perte);
            $this->em->flush();

            return $perte;
        });
    }
}
