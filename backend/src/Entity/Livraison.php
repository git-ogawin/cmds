<?php

declare(strict_types=1);

namespace App\Entity;

use App\Enum\StatutLivraison;
use App\Repository\LivraisonRepository;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Uid\Uuid;

#[ORM\Entity(repositoryClass: LivraisonRepository::class)]
class Livraison
{
    #[ORM\Id]
    #[ORM\Column(type: 'uuid', unique: true)]
    private Uuid $id;

    #[ORM\ManyToOne(targetEntity: Vehicule::class)]
    #[ORM\JoinColumn(nullable: false)]
    private Vehicule $vehicule;

    #[ORM\ManyToOne(targetEntity: User::class)]
    #[ORM\JoinColumn(nullable: false)]
    private User $chauffeur;

    #[ORM\Column(enumType: StatutLivraison::class)]
    private StatutLivraison $statut;

    #[ORM\Column(nullable: true)]
    private ?\DateTimeImmutable $dateDepart = null;

    #[ORM\Column(nullable: true)]
    private ?\DateTimeImmutable $dateArrivee = null;

    /*
     * Informations concernant un incident éventuel.
     */
    #[ORM\Column(length: 100, nullable: true)]
    private ?string $incidentType = null;

    #[ORM\Column(type: 'text', nullable: true)]
    private ?string $incidentDescription = null;

    #[ORM\Column(nullable: true)]
    private ?\DateTimeImmutable $dateIncident = null;

    #[ORM\Column(type: 'text', nullable: true)]
    private ?string $incidentResolution = null;

    #[ORM\Column(nullable: true)]
    private ?\DateTimeImmutable $dateResolutionIncident = null;



    /**
     * Une même tournée peut regrouper plusieurs transferts.
     *
     * @var Collection<int, Transfert>
     */
    #[ORM\OneToMany(
        targetEntity: Transfert::class,
        mappedBy: 'livraison'
    )]
    private Collection $transferts;

    public function __construct()
    {
        $this->id = Uuid::v7();
        $this->statut = StatutLivraison::EN_PREPARATION;
        $this->transferts = new ArrayCollection();
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    public function getVehicule(): Vehicule
    {
        return $this->vehicule;
    }

    public function setVehicule(Vehicule $vehicule): static
    {
        $this->vehicule = $vehicule;

        return $this;
    }

    public function getChauffeur(): User
    {
        return $this->chauffeur;
    }

    public function setChauffeur(User $chauffeur): static
    {
        $this->chauffeur = $chauffeur;

        return $this;
    }

    public function getStatut(): StatutLivraison
    {
        return $this->statut;
    }

    public function setStatut(StatutLivraison $statut): static
    {
        $this->statut = $statut;

        return $this;
    }

    public function getDateDepart(): ?\DateTimeImmutable
    {
        return $this->dateDepart;
    }

    public function setDateDepart(?\DateTimeImmutable $dateDepart): static
    {
        $this->dateDepart = $dateDepart;

        return $this;
    }

    public function getDateArrivee(): ?\DateTimeImmutable
    {
        return $this->dateArrivee;
    }

    public function setDateArrivee(?\DateTimeImmutable $dateArrivee): static
    {
        $this->dateArrivee = $dateArrivee;

        return $this;
    }

    public function getIncidentType(): ?string
    {
        return $this->incidentType;
    }

    public function setIncidentType(?string $incidentType): static
    {
        $this->incidentType = $incidentType;

        return $this;
    }

    public function getIncidentDescription(): ?string
    {
        return $this->incidentDescription;
    }

    public function setIncidentDescription(?string $incidentDescription): static
    {
        $this->incidentDescription = $incidentDescription;

        return $this;
    }

    public function getDateIncident(): ?\DateTimeImmutable
    {
        return $this->dateIncident;
    }

    public function setDateIncident(?\DateTimeImmutable $dateIncident): static
    {
        $this->dateIncident = $dateIncident;

        return $this;
    }

    public function getIncidentResolution(): ?string
    {
        return $this->incidentResolution;
    }

    public function setIncidentResolution(?string $incidentResolution): static
    {
        $this->incidentResolution = $incidentResolution;

        return $this;
    }

    public function getDateResolutionIncident(): ?\DateTimeImmutable
    {
        return $this->dateResolutionIncident;
    }

    public function setDateResolutionIncident(
        ?\DateTimeImmutable $dateResolutionIncident
    ): static {
        $this->dateResolutionIncident = $dateResolutionIncident;

        return $this;
    }

    /**
     * @return Collection<int, Transfert>
     */
    public function getTransferts(): Collection
    {
        return $this->transferts;
    }

    public function addTransfert(Transfert $transfert): static
    {
        if (!$this->transferts->contains($transfert)) {
            $this->transferts->add($transfert);
            $transfert->setLivraison($this);
        }

        return $this;
    }

    public function removeTransfert(Transfert $transfert): static
    {
        if (
            $this->transferts->removeElement($transfert)
            && $transfert->getLivraison() === $this
        ) {
            $transfert->setLivraison(null);
        }

        return $this;
    }
}
