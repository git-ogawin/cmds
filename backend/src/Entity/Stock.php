<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\StockRepository;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Uuid;

#[ORM\Entity(repositoryClass: StockRepository::class)]
#[ORM\UniqueConstraint(name: 'uniq_stock_produit_magasin', columns: ['produit_id', 'magasin_id'])]
class Stock
{
    #[ORM\Id]
    #[ORM\Column(type: 'uuid', unique: true)]
    private Uuid $id;

    #[ORM\ManyToOne(targetEntity: Produit::class)]
    #[ORM\JoinColumn(nullable: false)]
    private Produit $produit;

    #[ORM\ManyToOne(targetEntity: Magasin::class, inversedBy: 'stocks')]
    #[ORM\JoinColumn(nullable: false)]
    private Magasin $magasin;

    #[ORM\Column(type: 'decimal', precision: 10, scale: 3)]
    private string $quantite = '0';

    #[ORM\Column(type: 'decimal', precision: 10, scale: 2, nullable: true)]
    private ?string $prixVenteDetail = null;

    #[ORM\Column(type: 'decimal', precision: 10, scale: 2, nullable: true)]
    private ?string $prixVenteGros = null;



    public function __construct()
    {
        $this->id = Uuid::v7();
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

    public function getQuantite(): string
    {
        return $this->quantite;
    }

    public function setQuantite(string $quantite): static
    {
        $this->quantite = $quantite;

        return $this;
    }
    public function getPrixVenteDetail(): ?string
    {
        return $this->prixVenteDetail;
    }

    public function setPrixVenteDetail(?string $prixVenteDetail): static
    {
        $this->prixVenteDetail = $prixVenteDetail;
        return $this;
    }

    public function getPrixVenteGros(): ?string
    {
        return $this->prixVenteGros;
    }

    public function setPrixVenteGros(?string $prixVenteGros): static
    {
        $this->prixVenteGros = $prixVenteGros;
        return $this;
    }

}
