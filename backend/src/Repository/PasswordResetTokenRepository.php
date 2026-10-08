<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\PasswordResetToken;
use App\Entity\User;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

final class PasswordResetTokenRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, PasswordResetToken::class);
    }

    /**
     * Invalide tous les anciens tokens encore actifs d'un utilisateur.
     */
    public function invaliderPourUtilisateur(User $user): int
    {
        return $this->createQueryBuilder('t')
            ->update()
            ->set('t.utilise', ':utilise')
            ->where('t.user = :user')
            ->andWhere('t.utilise = false')
            ->setParameter('utilise', true)
            ->setParameter('user', $user)
            ->getQuery()
            ->execute();
    }

    /**
     * Supprime les tokens expirés ou déjà utilisés.
     */
    public function supprimerAnciensTokens(): int
    {
        return $this->createQueryBuilder('t')
            ->delete()
            ->where('t.utilise = true')
            ->orWhere('t.expiresAt < :now')
            ->setParameter('now', new \DateTimeImmutable())
            ->getQuery()
            ->execute();
    }
}
