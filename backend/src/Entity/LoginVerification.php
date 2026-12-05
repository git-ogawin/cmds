<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\LoginVerificationRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Uuid;

#[ORM\Entity(repositoryClass: LoginVerificationRepository::class)]
#[ORM\Table(
    name: 'login_verification',
    indexes: [
        new ORM\Index(
            name: 'idx_login_verification_user',
            columns: ['user_id']
        )
    ]
)]
class LoginVerification
{
    private const DUREE_VALIDITE_MINUTES = 10;

    public const MAX_TENTATIVES = 10;

    #[ORM\Id]
    #[ORM\Column(type: 'uuid', unique: true)]
    private Uuid $id;

    #[ORM\ManyToOne(targetEntity: User::class)]
    #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
    private User $user;

    #[ORM\Column(length: 64, unique: true)]
    private string $challengeTokenHash;

    #[ORM\Column(length: 64)]
    private string $codeHash;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    private \DateTimeImmutable $createdAt;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    private \DateTimeImmutable $sentAt;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    private \DateTimeImmutable $expiresAt;

    #[ORM\Column(options: ['default' => 0])]
    private int $tentatives = 0;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE, nullable: true)]
    private ?\DateTimeImmutable $usedAt = null;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE, nullable: true)]
    private ?\DateTimeImmutable $invalidatedAt = null;

    public function __construct(
        User $user,
        string $challengeTokenHash,
        string $codeHash,
        \DateTimeImmutable $now
    ) {
        $this->id = Uuid::v7();
        $this->user = $user;
        $this->challengeTokenHash = $challengeTokenHash;
        $this->codeHash = $codeHash;
        $this->createdAt = $now;
        $this->sentAt = $now;
        $this->expiresAt = $now->modify(
            '+' . self::DUREE_VALIDITE_MINUTES . ' minutes'
        );
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    public function getUser(): User
    {
        return $this->user;
    }

    public function getCodeHash(): string
    {
        return $this->codeHash;
    }

    public function getSentAt(): \DateTimeImmutable
    {
        return $this->sentAt;
    }

    public function getExpiresAt(): \DateTimeImmutable
    {
        return $this->expiresAt;
    }

    public function getTentatives(): int
    {
        return $this->tentatives;
    }

    public function getUsedAt(): ?\DateTimeImmutable
    {
        return $this->usedAt;
    }

    public function getInvalidatedAt(): ?\DateTimeImmutable
    {
        return $this->invalidatedAt;
    }

    public function estUtilisable(\DateTimeImmutable $now): bool
    {
        return $this->usedAt === null
            && $this->invalidatedAt === null
            && $this->expiresAt > $now
            && $this->tentatives < self::MAX_TENTATIVES;
    }

    public function remplacerCode(
        string $codeHash,
        \DateTimeImmutable $now
    ): void {
        $this->codeHash = $codeHash;
        $this->sentAt = $now;
        $this->expiresAt = $now->modify(
            '+' . self::DUREE_VALIDITE_MINUTES . ' minutes'
        );
    }

    public function enregistrerEchec(
        \DateTimeImmutable $now
    ): void {
        ++$this->tentatives;

        if ($this->tentatives >= self::MAX_TENTATIVES) {
            $this->invalidatedAt = $now;
        }
    }

    public function marquerUtilise(
        \DateTimeImmutable $now
    ): void {
        $this->usedAt = $now;
    }

    public function invalider(
        \DateTimeImmutable $now
    ): void {
        $this->invalidatedAt = $now;
    }
}
