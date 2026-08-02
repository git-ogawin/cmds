<?php

declare(strict_types=1);

namespace App\Entity;

use App\Enum\Unite;
use App\Repository\ProduitRepository;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Uuid;
use Symfony\Component\Validator\Constraints as Assert;

#[ORM\Entity(repositoryClass: ProduitRepository::class)]
class Produit
{
    #[ORM\Id]
    #[ORM\Column(type: 'uuid', unique: true)]
    private Uuid $id;

    #[ORM\Column(length: 255)]
    #[Assert\NotBlank]
    private string $nom;

    #[ORM\Column(length: 100)]
    private string $categorie;

    // L'unité pour les achats et la vente en gros (ex: Carton, Sac)
#[ORM\Column(length: 50)]
private string $uniteGros = 'Carton';

// L'unité pour la vente au détail (ex: Pièce, Kg)
#[ORM\Column(length: 50)]
private string $uniteDetail = 'Pièce';

// L'équivalence : combien d'unités détail dans 1 unité gros ? (ex: 1 Carton = 12 Pièces)
#[ORM\Column]
private int $equivalence = 1;


    #[ORM\Column(type: 'decimal', precision: 10, scale: 2)]
    private string $prixAchat;

    #[ORM\Column(type: 'decimal', precision: 10, scale: 2)]
    private string $prixVenteDetail;

    #[ORM\Column(type: 'decimal', precision: 10, scale: 2)]
    private string $prixVenteGros;

    #[ORM\Column(length: 100, nullable: true)]
    private ?string $temperatureConservation = null;

    public function __construct()
    {
        $this->id = Uuid::v7();
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    public function getNom(): string
    {
        return $this->nom;
    }

    public function setNom(string $nom): static
    {
        $this->nom = $nom;

        return $this;
    }

    public function getCategorie(): string
    {
        return $this->categorie;
    }

    public function setCategorie(string $categorie): static
    {
        $this->categorie = $categorie;

        return $this;
    }



    public function getPrixAchat(): string
    {
        return $this->prixAchat;
    }

    public function setPrixAchat(string $prixAchat): static
    {
        $this->prixAchat = $prixAchat;

        return $this;
    }

    public function getPrixVenteDetail(): string
    {
        return $this->prixVenteDetail;
    }

    public function setPrixVenteDetail(string $prixVenteDetail): static
    {
        $this->prixVenteDetail = $prixVenteDetail;

        return $this;
    }

    public function getPrixVenteGros(): string
    {
        return $this->prixVenteGros;
    }

    public function setPrixVenteGros(string $prixVenteGros): static
    {
        $this->prixVenteGros = $prixVenteGros;

        return $this;
    }

    public function getTemperatureConservation(): ?string
    {
        return $this->temperatureConservation;
    }

    public function setTemperatureConservation(?string $temperatureConservation): static
    {
        $this->temperatureConservation = $temperatureConservation;

        return $this;
    }
        public function getUniteGros(): string
    {
        return $this->uniteGros;
    }

    public function setUniteGros(string $uniteGros): static
    {
        $this->uniteGros = $uniteGros;
        return $this;
    }

    public function getUniteDetail(): string
    {
        return $this->uniteDetail;
    }

    public function setUniteDetail(string $uniteDetail): static
    {
        $this->uniteDetail = $uniteDetail;
        return $this;
    }

    public function getEquivalence(): int
    {
        return $this->equivalence;
    }

    public function setEquivalence(int $equivalence): static
    {
        $this->equivalence = $equivalence;
        return $this;
    }
}
