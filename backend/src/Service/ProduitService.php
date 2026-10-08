<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Produit;
use App\Repository\StockRepository;

/**
 * Reinitialise les surcharges de prix par magasin (Stock::prixVenteDetail/
 * prixVenteGros) quand le prix de base du catalogue change — sinon un
 * magasin resterait bloque sur un ancien prix de reference sans que
 * personne ne s'en apercoive.
 */
final class ProduitService
{
    public function __construct(private readonly StockRepository $stocks)
    {
    }

    public function reinitialiserSurchargesPrix(Produit $produit, bool $detailChange, bool $grosChange): void
    {
        if (!$detailChange && !$grosChange) {
            return;
        }

        foreach ($this->stocks->findBy(['produit' => $produit]) as $stock) {
            if ($detailChange) {
                $stock->setPrixVenteDetail(null);
            }
            if ($grosChange) {
                $stock->setPrixVenteGros(null);
            }
        }
        // pas de flush ici : l'appelant flush deja le produit modifie dans
        // le meme appel — Doctrine ecrit tout d'un coup, une seule transaction
    }
}
