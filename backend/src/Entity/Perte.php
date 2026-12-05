<?php

declare(strict_types=1);

namespace App\Entity;

use App\Enum\CausePerte;
use App\Repository\PerteRepository;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Uuid;
use Symfony\Component\Validator\Constraints as Assert;

#[ORM\Entity(repositoryClass: PerteRepository::class)]
#[ORM\Index(name: 'idx_perte_date', columns: ['date'])]
#[ORM\Index(name: 'idx_perte_magasin', columns: ['magasin_id'])]
#[ORM\Index(name: 'idx_perte_produit', columns: ['produit_id'])]
class Perte
{
    #[ORM\Id]
    #[ORM\Column(type: 'uuid', unique: true)]
    private Uuid $id;

    #[ORM\ManyToOne(targetEntity: Magasin::class)]
    #[ORM\JoinColumn(nullable: false, onDelete: 'RESTRICT')]
    private Magasin $magasin;

    #[ORM\ManyToOne(targetEntity: Produit::class)]
    #[ORM\JoinColumn(nullable: false, onDelete: 'RESTRICT')]
    private Produit $produit;

    #[ORM\Column(type: 'decimal', precision: 10, scale: 3)]
    private string $quantite = '0';

    #[ORM\Column(enumType: CausePerte::class)]
    private CausePerte $cause;

    #[ORM\Column(length: 500, nullable: true)]
    #[Assert\Length(max: 500)]
    private ?string $commentaire = null;

    #[ORM\ManyToOne(targetEntity: User::class)]
    #[ORM\JoinColumn(nullable: false, onDelete: 'RESTRICT')]
    private User $declarePar;

    #[ORM\Column(type: 'datetime_immutable')]
    private \DateTimeImmutable $date;

    #[ORM\Column(type: 'decimal', precision: 10, scale: 2, nullable: true)]
private ?string $prixAchatUnitaire = null;
    public function __construct()
    {
        $this->id = Uuid::v7();
        $this->date = new \DateTimeImmutable();
    }

    public function getId(): Uuid { return $this->id; }
    public function getMagasin(): Magasin { return $this->magasin; }
    public function setMagasin(Magasin $magasin): static { $this->magasin = $magasin; return $this; }
    public function getProduit(): Produit { return $this->produit; }
    public function setProduit(Produit $produit): static { $this->produit = $produit; return $this; }
    public function getQuantite(): string { return $this->quantite; }
    public function setQuantite(string $quantite): static { $this->quantite = $quantite; return $this; }
    public function getCause(): CausePerte { return $this->cause; }
    public function setCause(CausePerte $cause): static { $this->cause = $cause; return $this; }
    public function getCommentaire(): ?string { return $this->commentaire; }
    public function setCommentaire(?string $commentaire): static { $this->commentaire = $commentaire; return $this; }
    public function getDeclarePar(): User { return $this->declarePar; }
    public function setDeclarePar(User $user): static { $this->declarePar = $user; return $this; }
    public function getDate(): \DateTimeImmutable { return $this->date; }
    public function getPrixAchatUnitaire(): ?string { return $this->prixAchatUnitaire; }
    public function setPrixAchatUnitaire(?string $prixAchatUnitaire): static { $this->prixAchatUnitaire = $prixAchatUnitaire; return $this; }
}
