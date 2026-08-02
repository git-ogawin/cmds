<?php

declare(strict_types=1);

namespace App\Security\Voter;

use App\Entity\Magasin;
use App\Entity\User;
use Symfony\Component\Security\Core\Authentication\Token\TokenInterface;
use Symfony\Component\Security\Core\Authorization\Voter\Voter;

/**
 * Autorisation PAR RESSOURCE (en plus des roles verifies par access_control) :
 * un gerant/caissier/vendeur ne doit toucher que les donnees de SON magasin.
 * ROLE_ADMIN passe toujours. Voir cahier des charges, section 9, point 3.
 *
 * S'utilise sur n'importe quelle entite liee a un magasin, en passant son
 * ->getMagasin() : $this->denyAccessUnlessGranted('EDIT', $vente->getMagasin());
 */
class MagasinVoter extends Voter
{
    public const EDIT = 'EDIT';
    public const VIEW = 'VIEW';

    protected function supports(string $attribute, mixed $subject): bool
    {
        return in_array($attribute, [self::EDIT, self::VIEW], true) && $subject instanceof Magasin;
    }

    protected function voteOnAttribute(string $attribute, mixed $subject, TokenInterface $token): bool
    {
        $user = $token->getUser();
        if (!$user instanceof User) {
            return false;
        }

        if (in_array('ROLE_ADMIN', $user->getRoles(), true)) {
            return true;
        }

        /** @var Magasin $magasin */
        $magasin = $subject;
        $magasinUtilisateur = $user->getMagasin();

        return $magasinUtilisateur !== null && $magasinUtilisateur->getId()->equals($magasin->getId());
    }
}
