<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\User;
use App\Enum\TypeMagasin;

/**
 * Centralise la question "cet utilisateur beneficie-t-il des privileges
 * elargis du gerant du magasin central ?" — utilisee partout ou ca compte
 * (Achats, Stock, bientot Transferts/Produits), plutot que de repeter la
 * meme comparaison de type de magasin dans chaque controleur.
 */
final class PrivilegeMagasinCentral
{
    public function verifier(User $user): bool
    {
        return $user->getMagasin()?->getType() === TypeMagasin::CENTRAL;
    }
}