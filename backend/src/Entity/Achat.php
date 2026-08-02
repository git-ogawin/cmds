<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\AchatRepository;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Uuid;

#[ORM\Entity(repositoryClass: AchatRepository::class)]
class Achat
{
    #[ORM\Id]
    #[ORM\Column(type: 'uuid', unique: true)]
    private Uuid $id;

    #[ORM\Column(length: 255)]
    private string $fournisseur;

    #[ORM\ManyToOne(targetEntity: Magasin::class)]
    #[ORM\JoinColumn(nullable: false)]
    private Magasin $magasin;

    #[ORM\Column]
    private \DateTimeImmutable $date;

    #[ORM\Column(type: 'decimal', precision: 10, scale: 2)]
    private string $montantTotal = '0.00';

    /** @var Collection<int, LigneAchat> */
    #[ORM\OneToMany(targetEntity: LigneAchat::class, mappedBy: 'achat', cascade: ['persist', 'remove'])]
    private Collection $lignes;

    public function __construct()
    {
        $this->id = Uuid::v7();
        $this->date = new \DateTimeImmutable();
        $this->lignes = new ArrayCollection();
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    public function getFournisseur(): string
    {
        return $this->fournisseur;
    }

    public function setFournisseur(string $fournisseur): static
    {
        $this->fournisseur = $fournisseur;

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
     * @return Collection<int, LigneAchat>
     */
    public function getLignes(): Collection
    {
        return $this->lignes;
    }

    public function addLigne(LigneAchat $ligne): static
    {
        if (!$this->lignes->contains($ligne)) {
            $this->lignes->add($ligne);
            $ligne->setAchat($this);
        }

        return $this;
    }

    public function removeLigne(LigneAchat $ligne): static
    {
        $this->lignes->removeElement($ligne);

        return $this;
    }
}
