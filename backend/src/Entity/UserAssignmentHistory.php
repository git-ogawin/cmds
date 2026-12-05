<?php

declare(strict_types=1);

namespace App\Entity;

use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Uuid;

#[ORM\Entity]
#[ORM\Table(
    name: 'user_assignment_history',
    indexes: [
        new ORM\Index(
            name: 'idx_assignment_history_user_date',
            columns: ['user_id', 'date_debut']
        )
    ]
)]
class UserAssignmentHistory
{
    #[ORM\Id]
    #[ORM\Column(type: 'uuid', unique: true)]
    private Uuid $id;

    #[ORM\ManyToOne(targetEntity: User::class)]
    #[ORM\JoinColumn(nullable: false, onDelete: 'RESTRICT')]
    private User $user;

    #[ORM\Column(type: Types::JSON)]
    private array $roles = [];

    #[ORM\ManyToOne(targetEntity: Magasin::class)]
    #[ORM\JoinColumn(nullable: true, onDelete: 'SET NULL')]
    private ?Magasin $magasin = null;

    #[ORM\Column(length: 255, nullable: true)]
    private ?string $magasinNom = null;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    private \DateTimeImmutable $dateDebut;

    #[ORM\Column(
        type: Types::DATETIME_IMMUTABLE,
        nullable: true
    )]
    private ?\DateTimeImmutable $dateFin = null;

    #[ORM\ManyToOne(targetEntity: User::class)]
    #[ORM\JoinColumn(nullable: true, onDelete: 'SET NULL')]
    private ?User $modifiePar = null;

    #[ORM\Column(type: Types::TEXT, nullable: true)]
    private ?string $motif = null;

    public function __construct(
        User $user,
        array $roles,
        ?Magasin $magasin,
        \DateTimeImmutable $dateDebut,
        ?User $modifiePar = null,
        ?string $motif = null
    ) {
        $this->id = Uuid::v7();
        $this->user = $user;
        $this->roles = array_values(array_unique($roles));
        $this->magasin = $magasin;
        $this->magasinNom = $magasin?->getNom();
        $this->dateDebut = $dateDebut;
        $this->modifiePar = $modifiePar;
        $this->motif = $motif !== null
            ? (trim($motif) !== '' ? trim($motif) : null)
            : null;
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    public function getUser(): User
    {
        return $this->user;
    }

    public function getRoles(): array
    {
        return $this->roles;
    }

    public function getMagasin(): ?Magasin
    {
        return $this->magasin;
    }

    public function getMagasinNom(): ?string
    {
        return $this->magasinNom;
    }

    public function getDateDebut(): \DateTimeImmutable
    {
        return $this->dateDebut;
    }

    public function getDateFin(): ?\DateTimeImmutable
    {
        return $this->dateFin;
    }

    public function setDateFin(
        ?\DateTimeImmutable $dateFin
    ): static {
        if (
            $dateFin !== null &&
            $dateFin < $this->dateDebut
        ) {
            throw new \InvalidArgumentException(
                'La date de fin ne peut pas précéder la date de début.'
            );
        }

        $this->dateFin = $dateFin;

        return $this;
    }

    public function getModifiePar(): ?User
    {
        return $this->modifiePar;
    }

    public function getMotif(): ?string
    {
        return $this->motif;
    }
}