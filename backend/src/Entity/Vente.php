<?php

declare(strict_types=1);

namespace App\Entity;

use App\Enum\StatutVente;
use App\Enum\TypeVente;
use App\Repository\VenteRepository;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Uuid;
use Symfony\Component\Validator\Constraints as Assert;

#[ORM\Entity(repositoryClass: VenteRepository::class)]
#[ORM\UniqueConstraint(name: 'uniq_vente_numero', columns: ['numero'])]
class Vente
{
    #[ORM\Id]
    #[ORM\Column(type: 'uuid', unique: true)]
    private Uuid $id;

    /**
     * Numero lisible affiche sur le reçu (distinct de l'id UUID), ex: V-20260720-0001.
     */
    #[ORM\Column(length: 50)]
    private string $numero;

    #[ORM\ManyToOne(targetEntity: Magasin::class)]
    #[ORM\JoinColumn(nullable: false)]
    private Magasin $magasin;

    #[ORM\ManyToOne(targetEntity: User::class)]
    #[ORM\JoinColumn(nullable: false)]
    private User $caissier;

    #[ORM\Column(enumType: TypeVente::class)]
    private TypeVente $type;

    #[ORM\Column(enumType: StatutVente::class)]
    private StatutVente $statut;

    #[ORM\Column(length: 255, nullable: true)]
    private ?string $clientNom = null;

    #[ORM\Column(length: 255, nullable: true)]
    private ?string $clientPrenom = null;

    #[ORM\Column(length: 15, nullable: true)]
    #[Assert\Regex(
        pattern: '/^01[0-9]{8}$/',
        message: 'Le numéro doit commencer par 01 et contenir exactement 10 chiffres.'
    )]
    private ?string $clientTelephone = null;

    #[ORM\Column]
    private \DateTimeImmutable $date;

    #[ORM\Column(type: 'decimal', precision: 10, scale: 2)]
    private string $montantTotal = '0.00';

    /** @var Collection<int, LigneVente> */
    #[ORM\OneToMany(targetEntity: LigneVente::class, mappedBy: 'vente', cascade: ['persist', 'remove'])]
    private Collection $lignes;

    public function __construct()
    {
        $this->id = Uuid::v7();
        $this->date = new \DateTimeImmutable();
        $this->statut = StatutVente::PAYEE;
        $this->lignes = new ArrayCollection();
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    public function getNumero(): string
    {
        return $this->numero;
    }

    public function setNumero(string $numero): static
    {
        $this->numero = $numero;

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

    public function getCaissier(): User
    {
        return $this->caissier;
    }

    public function setCaissier(User $caissier): static
    {
        $this->caissier = $caissier;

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

    public function getStatut(): StatutVente
    {
        return $this->statut;
    }

    public function setStatut(StatutVente $statut): static
    {
        $this->statut = $statut;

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

    public function getMontantTotal(): string
    {
        return $this->montantTotal;
    }

    public function setMontantTotal(string $montantTotal): static
    {
        $this->montantTotal = $montantTotal;

        return $this;
    }

    /**
     * @return Collection<int, LigneVente>
     */
    public function getLignes(): Collection
    {
        return $this->lignes;
    }

    public function addLigne(LigneVente $ligne): static
    {
        if (!$this->lignes->contains($ligne)) {
            $this->lignes->add($ligne);
            $ligne->setVente($this);
        }

        return $this;
    }

    public function removeLigne(LigneVente $ligne): static
    {
        $this->lignes->removeElement($ligne);

        return $this;
    }

    public function getClientNom(): ?string { return $this->clientNom; }
    public function setClientNom(?string $clientNom): static { $this->clientNom = $clientNom; return $this; }

    public function getClientPrenom(): ?string { return $this->clientPrenom; }
    public function setClientPrenom(?string $clientPrenom): static { $this->clientPrenom = $clientPrenom; return $this; }

    public function getClientTelephone(): ?string { return $this->clientTelephone; }
    public function setClientTelephone(?string $clientTelephone): static { $this->clientTelephone = $clientTelephone; return $this; }
}
