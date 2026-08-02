<?php

declare(strict_types=1);

namespace App\Entity;

use App\Enum\StatutTransfert;
use App\Repository\TransfertRepository;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Uuid;

#[ORM\Entity(repositoryClass: TransfertRepository::class)]
class Transfert
{
    #[ORM\Id]
    #[ORM\Column(type: 'uuid', unique: true)]
    private Uuid $id;

    /**
     * Un "arret" d'une tournee : un magasin source vers un magasin destination.
     */
    #[ORM\ManyToOne(targetEntity: Magasin::class)]
    #[ORM\JoinColumn(nullable: false)]
    private Magasin $magasinSource;

    #[ORM\ManyToOne(targetEntity: Magasin::class)]
    #[ORM\JoinColumn(nullable: false)]
    private Magasin $magasinDestination;

    #[ORM\Column(enumType: StatutTransfert::class)]
    private StatutTransfert $statut;

    #[ORM\Column]
    private \DateTimeImmutable $date;

    /**
     * Plusieurs Transfert peuvent partager la meme Livraison (une tournee,
     * plusieurs destinations D, H... a partir du meme magasin source).
     */
    #[ORM\ManyToOne(targetEntity: Livraison::class, inversedBy: 'transferts')]
    #[ORM\JoinColumn(nullable: true)]
    private ?Livraison $livraison = null;

    /** @var Collection<int, LigneTransfert> */
    #[ORM\OneToMany(targetEntity: LigneTransfert::class, mappedBy: 'transfert', cascade: ['persist', 'remove'])]
    private Collection $lignes;

    public function __construct()
    {
        $this->id = Uuid::v7();
        $this->date = new \DateTimeImmutable();
        $this->statut = StatutTransfert::EN_PREPARATION;
        $this->lignes = new ArrayCollection();
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    public function getMagasinSource(): Magasin
    {
        return $this->magasinSource;
    }

    public function setMagasinSource(Magasin $magasinSource): static
    {
        $this->magasinSource = $magasinSource;

        return $this;
    }

    public function getMagasinDestination(): Magasin
    {
        return $this->magasinDestination;
    }

    public function setMagasinDestination(Magasin $magasinDestination): static
    {
        $this->magasinDestination = $magasinDestination;

        return $this;
    }

    public function getStatut(): StatutTransfert
    {
        return $this->statut;
    }

    public function setStatut(StatutTransfert $statut): static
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

    public function getLivraison(): ?Livraison
    {
        return $this->livraison;
    }

    public function setLivraison(?Livraison $livraison): static
    {
        $this->livraison = $livraison;

        return $this;
    }

    /**
     * @return Collection<int, LigneTransfert>
     */
    public function getLignes(): Collection
    {
        return $this->lignes;
    }

    public function addLigne(LigneTransfert $ligne): static
    {
        if (!$this->lignes->contains($ligne)) {
            $this->lignes->add($ligne);
            $ligne->setTransfert($this);
        }

        return $this;
    }

    public function removeLigne(LigneTransfert $ligne): static
    {
        $this->lignes->removeElement($ligne);

        return $this;
    }
}
