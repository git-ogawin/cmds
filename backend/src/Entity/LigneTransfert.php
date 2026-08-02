<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\LigneTransfertRepository;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Uuid;

#[ORM\Entity(repositoryClass: LigneTransfertRepository::class)]
class LigneTransfert
{
    #[ORM\Id]
    #[ORM\Column(type: 'uuid', unique: true)]
    private Uuid $id;

    #[ORM\ManyToOne(targetEntity: Transfert::class, inversedBy: 'lignes')]
    #[ORM\JoinColumn(nullable: false)]
    private Transfert $transfert;

    #[ORM\ManyToOne(targetEntity: Produit::class)]
    #[ORM\JoinColumn(nullable: false)]
    private Produit $produit;

    #[ORM\Column(type: 'decimal', precision: 10, scale: 3)]
    private string $quantite;

    public function __construct()
    {
        $this->id = Uuid::v7();
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    public function getTransfert(): Transfert
    {
        return $this->transfert;
    }

    public function setTransfert(Transfert $transfert): static
    {
        $this->transfert = $transfert;

        return $this;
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

    public function getQuantite(): string
    {
        return $this->quantite;
    }

    public function setQuantite(string $quantite): static
    {
        $this->quantite = $quantite;

        return $this;
    }
}
