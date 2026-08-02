<?php

declare(strict_types=1);

namespace App\Entity;

use App\Enum\TypeMouvementStock;
use App\Repository\MouvementStockRepository;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Uuid;

#[ORM\Entity(repositoryClass: MouvementStockRepository::class)]
class MouvementStock
{
    #[ORM\Id]
    #[ORM\Column(type: 'uuid', unique: true)]
    private Uuid $id;

    #[ORM\ManyToOne(targetEntity: Produit::class)]
    #[ORM\JoinColumn(nullable: false)]
    private Produit $produit;

    #[ORM\ManyToOne(targetEntity: Magasin::class)]
    #[ORM\JoinColumn(nullable: false)]
    private Magasin $magasin;

    #[ORM\Column(enumType: TypeMouvementStock::class)]
    private TypeMouvementStock $type;

    #[ORM\Column(type: 'decimal', precision: 10, scale: 3)]
    private string $quantite;

    #[ORM\Column]
    private \DateTimeImmutable $date;

    /**
     * Type de l'objet a l'origine du mouvement : 'vente', 'achat' ou 'transfert'.
     * Pas de vraie relation Doctrine ici, car la source est polymorphe (voir le cahier des charges).
     */
    #[ORM\Column(length: 20, nullable: true)]
    private ?string $referenceType = null;

    #[ORM\Column(type: 'uuid', nullable: true)]
    private ?Uuid $referenceId = null;

    public function __construct()
    {
        $this->id = Uuid::v7();
        $this->date = new \DateTimeImmutable();
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    public function getProduit(): Produit
    {
        return $this->produit;
    }

    public function setProduit(Produit $produit): static
    {
        $this->produit = $produit;

        return $this;
    }

    public function getMagasin(): Magasin
    {
        return $this->magasin;
    }

    public function setMagasin(Magasin $magasin): static
    {
        $this->magasin = $magasin;

        return $this;
    }

    public function getType(): TypeMouvementStock
    {
        return $this->type;
    }

    public function setType(TypeMouvementStock $type): static
    {
        $this->type = $type;

        return $this;
    }

    public function getQuantite(): string
    {
        return $this->quantite;
    }

    public function setQuantite(string $quantite): static
    {
        $this->quantite = $quantite;

        return $this;
    }

    public function getDate(): \DateTimeImmutable
    {
        return $this->date;
    }

    public function setDate(\DateTimeImmutable $date): static
    {
        $this->date = $date;

        return $this;
    }

    public function getReferenceType(): ?string
    {
        return $this->referenceType;
    }

    public function setReferenceType(?string $referenceType): static
    {
        $this->referenceType = $referenceType;

        return $this;
    }

    public function getReferenceId(): ?Uuid
    {
        return $this->referenceId;
    }

    public function setReferenceId(?Uuid $referenceId): static
    {
        $this->referenceId = $referenceId;

        return $this;
    }
}
