<?php

declare(strict_types=1);

namespace App\Repository;
use App\Entity\User;
use App\Entity\Magasin;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Magasin>
 */
class MagasinRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Magasin::class);
    }

    public function findAccessibleBy(User $user): array
{
    if (in_array('ROLE_ADMIN', $user->getRoles(), true)) {
        return $this->findBy(['actif' => true]);
    }
    return $user->getMagasin() ? [$user->getMagasin()] : [];
}
}
