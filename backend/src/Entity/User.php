<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\UserRepository;
use Doctrine\ORM\Mapping as ORM;
use InvalidArgumentException;
use Doctrine\DBAL\Types\Types;
use Symfony\Bridge\Doctrine\Validator\Constraints\UniqueEntity;
use Symfony\Component\Security\Core\User\PasswordAuthenticatedUserInterface;
use Symfony\Component\Security\Core\User\UserInterface;
use Symfony\Component\Uid\Uuid;
use Symfony\Component\Validator\Constraints as Assert;

#[ORM\Entity(repositoryClass: UserRepository::class)]
#[ORM\Table(name: 'user')]
#[ORM\UniqueConstraint(
    name: 'uniq_user_email',
    columns: ['email']
)]
#[UniqueEntity(
    fields: ['email'],
    message: 'Cette adresse e-mail est déjà utilisée.'
)]
class User implements UserInterface, PasswordAuthenticatedUserInterface
{
    public const ASSIGNABLE_ROLES = [
        'ROLE_ADMIN',
        'ROLE_GERANT',
        'ROLE_CAISSIER',
        'ROLE_VENDEUR',
        'ROLE_CHAUFFEUR',
        'ROLE_COMPTABLE',
    ];

    #[ORM\Id]
    #[ORM\Column(type: 'uuid', unique: true)]
    private Uuid $id;

    #[ORM\Column(length: 180, unique: true)]
    #[Assert\NotBlank(message: 'L’adresse e-mail est obligatoire.')]
    #[Assert\Email(message: 'L’adresse e-mail n’est pas valide.')]
    #[Assert\Length(max: 180)]
    private string $email;

    #[ORM\Column(length: 255)]
    #[Assert\NotBlank(message: 'Le nom est obligatoire.')]
    #[Assert\Length(max: 255)]
    private string $nom;

    #[ORM\Column(length: 255)]
    #[Assert\NotBlank(message: 'Le prénom est obligatoire.')]
    #[Assert\Length(max: 255)]
    private string $prenom;

    #[ORM\Column(type: 'json')]
    #[Assert\All([
        new Assert\Choice(
            choices: self::ASSIGNABLE_ROLES,
            message: 'Ce rôle n’est pas autorisé.'
        )
    ])]
    private array $roles = [];

    #[ORM\Column]
    private string $password;

    #[ORM\Column(length: 15, nullable: true)]
    #[Assert\Regex(
        pattern: '/^01[0-9]{8}$/',
        message: 'Le numéro doit commencer par 01 et contenir exactement 10 chiffres.'
    )]
    private ?string $telephone = null;

    #[ORM\ManyToOne(
        targetEntity: Magasin::class,
        inversedBy: 'utilisateurs'
    )]
    #[ORM\JoinColumn(nullable: true)]
    private ?Magasin $magasin = null;

    #[ORM\Column(options: ['default' => true])]
    private bool $actif = true;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE, nullable: true)]
    private ?\DateTimeImmutable $lastLoginAt = null;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE, nullable: true)]
    private ?\DateTimeImmutable $lastEmailVerificationAt = null;

    public function __construct()
    {
        $this->id = Uuid::v7();
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    public function getEmail(): string
    {
        return $this->email;
    }

    public function setEmail(string $email): static
    {
        $this->email = mb_strtolower(trim($email));

        return $this;
    }

    public function getNom(): string
    {
        return $this->nom;
    }

    public function setNom(string $nom): static
    {
        $this->nom = trim($nom);

        return $this;
    }

    public function getPrenom(): string
    {
        return $this->prenom;
    }

    public function setPrenom(string $prenom): static
    {
        $this->prenom = trim($prenom);

        return $this;
    }

    public function getUserIdentifier(): string
    {
        return $this->email;
    }

    public function getRoles(): array
    {
        $roles = $this->roles;
        $roles[] = 'ROLE_USER';

        return array_values(array_unique($roles));
    }

    public function setRoles(array $roles): static
    {
        foreach ($roles as $role) {
            if (
                !is_string($role)
                || !in_array($role, self::ASSIGNABLE_ROLES, true)
            ) {
                throw new InvalidArgumentException(
                    sprintf(
                        'Le rôle "%s" n’est pas autorisé.',
                        (string) $role
                    )
                );
            }
        }

        $this->roles = array_values(array_unique($roles));

        return $this;
    }

    public function getPassword(): string
    {
        return $this->password;
    }

    public function setPasswordHash(string $passwordHash): static
    {
        if ($passwordHash === '') {
            throw new InvalidArgumentException(
                'Le hash du mot de passe ne peut pas être vide.'
            );
        }

        $this->password = $passwordHash;

        return $this;
    }

    public function eraseCredentials(): void
    {
    }

    public function getMagasin(): ?Magasin
    {
        return $this->magasin;
    }

    public function setMagasin(?Magasin $magasin): static
    {
        $this->magasin = $magasin;

        return $this;
    }

    public function getTelephone(): ?string
    {
        return $this->telephone;
    }

    public function setTelephone(?string $telephone): static
    {
        if ($telephone !== null) {
            $telephone = trim($telephone);
            $telephone = $telephone === '' ? null : $telephone;
        }

        $this->telephone = $telephone;

        return $this;
    }

    /**
 * Retourne uniquement les rôles professionnels attribués
 * directement à cet utilisateur.
 */
public function getAssignableRoles(): array
{
    return $this->roles;
}

    public function isActif(): bool
    {
        return $this->actif;
    }

    public function setActif(bool $actif): static
    {
        $this->actif = $actif;

        return $this;
    }
    public function getLastLoginAt(): ?\DateTimeImmutable
{
    return $this->lastLoginAt;
}

public function setLastLoginAt(?\DateTimeImmutable $date): static
{
    $this->lastLoginAt = $date;

    return $this;
}

public function getLastEmailVerificationAt(): ?\DateTimeImmutable
{
    return $this->lastEmailVerificationAt;
}

public function setLastEmailVerificationAt(?\DateTimeImmutable $date): static
{
    $this->lastEmailVerificationAt = $date;

    return $this;
}
}
