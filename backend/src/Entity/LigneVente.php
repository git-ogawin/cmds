<?php

declare(strict_types=1);

namespace App\Entity;

use App\Enum\TypeVente;
use App\Repository\LigneVenteRepository;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Uuid;

#[ORM\Entity(repositoryClass: LigneVenteRepository::class)]
class LigneVente
{
    #[ORM\Id]
    #[ORM\Column(type: 'uuid', unique: true)]
    private Uuid $id;

    #[ORM\ManyToOne(targetEntity: Vente::class, inversedBy: 'lignes')]
    #[ORM\JoinColumn(nullable: false)]
    private Vente $vente;

    #[ORM\ManyToOne(targetEntity: Produit::class)]
    #[ORM\JoinColumn(nullable: false)]
    private Produit $produit;

    #[ORM\Column(type: 'decimal', precision: 10, scale: 3)]
    private string $quantite;

    /**
     * Herite du type de la Vente par defaut, mais reste independant
     * pour permettre de melanger gros et detail dans une meme commande.
     */
    #[ORM\Column(enumType: TypeVente::class)]
    private TypeVente $type;

    /**
     * Prix reellement applique a cette ligne : jamais fige sur le prix catalogue,
     * modifiable a chaque vente (negociation, quantite, client habituel...).
     */
    #[ORM\Column(type: 'decimal', precision: 10, scale: 2)]
    private string $prixUnitaire;

    #[ORM\Column(type: 'decimal', precision: 10, scale: 2, nullable: true)]
private ?string $prixAchatUnitaire = null;
    public function __construct()
    {
        $this->id = Uuid::v7();
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    public function getVente(): Vente
    {
        return $this->vente;
    }

    public function setVente(Vente $vente): static
    {
        $this->vente = $vente;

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

    public function getType(): TypeVente
    {
        return $this->type;
    }

    public function setType(TypeVente $type): static
    {
        $this->type = $type;

        return $this;
    }

    public function getPrixUnitaire(): string
    {
        return $this->prixUnitaire;
    }

    public function setPrixUnitaire(string $prixUnitaire): static
    {
        $this->prixUnitaire = $prixUnitaire;

        return $this;
    }

    public function getPrixAchatUnitaire(): ?string
    {
        return $this->prixAchatUnitaire;
    }

    public function setPrixAchatUnitaire(?string $prixAchatUnitaire): static
    {
        $this->prixAchatUnitaire = $prixAchatUnitaire;

        return $this;
    }
}
