<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\LoginVerification;
use App\Entity\User;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

final class LoginVerificationRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, LoginVerification::class);
    }

    public function trouverParChallenge(
        string $challengeTokenHash
    ): ?LoginVerification {
        return $this->findOneBy([
            'challengeTokenHash' => $challengeTokenHash,
        ]);
    }

    /**
     * Invalide les demandes encore en cours pour cet utilisateur.
     */
    public function invaliderDemandesEnCours(
        User $user,
        \DateTimeImmutable $now
    ): void {
        $this->createQueryBuilder('v')
            ->update()
            ->set('v.invalidatedAt', ':now')
            ->where('v.user = :user')
            ->andWhere('v.usedAt IS NULL')
            ->andWhere('v.invalidatedAt IS NULL')
            ->setParameter('now', $now)
            ->setParameter('user', $user)
            ->getQuery()
            ->execute();
    }
}
