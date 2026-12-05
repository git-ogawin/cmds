<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\LigneVente;
use App\Entity\Magasin;
use App\Entity\Produit;
use App\Entity\User;
use App\Entity\Vente;
use App\Enum\StatutVente;
use App\Enum\TypeMouvementStock;
use App\Enum\TypeVente;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\Validator\Validator\ValidatorInterface;

class VenteService
{
    public function __construct(
        private readonly EntityManagerInterface $em,
        private readonly StockService $stockService,
        private readonly NumeroGeneratorService $numeroGenerator,
        private readonly ValidatorInterface $validator,
    ) {
    }

    public function creer(
        Magasin $magasin,
        User $caissier,
        TypeVente $type,
        array $lignes,
        ?string $clientNom = null,
        ?string $clientPrenom = null,
        ?string $clientTelephone = null,
    ): Vente {
        if (empty($lignes)) {
            throw new \DomainException('Une vente doit contenir au moins une ligne.');
        }

        return $this->em->wrapInTransaction(function () use (
            $magasin, $caissier, $type, $lignes, $clientNom, $clientPrenom, $clientTelephone
        ) {
            $vente = new Vente();
            $vente->setMagasin($magasin);
            $vente->setCaissier($caissier);
            $vente->setType($type);
            $vente->setNumero($this->numeroGenerator->generer($magasin));
            $vente->setStatut(StatutVente::COMMANDEE); // La vente est créée mais pas encore payée ni livrée
            $vente->setClientNom($clientNom ?: null);
            $vente->setClientPrenom($clientPrenom ?: null);
            $vente->setClientTelephone($clientTelephone ?: null);

            $total = '0.00';

            foreach ($lignes as $ligneData) {
                $produit = $this->em->getRepository(Produit::class)->find($ligneData['produitId'] ?? '');
                if (!$produit) {
                    throw new \DomainException(sprintf('Produit "%s" introuvable.', $ligneData['produitId'] ?? '?'));
                }

                $quantite = (string) $ligneData['quantite'];
                $prixUnitaire = (string) $ligneData['prixUnitaire'];
                $typeLigne = isset($ligneData['type']) ? TypeVente::tryFrom($ligneData['type']) ?? $type : $type;

                if (bccomp($quantite, '0', 3) <= 0) {
                    throw new \DomainException(sprintf('Quantité invalide pour "%s".', $produit->getNom()));
                }

                $quantiteStock = $this->convertirEnUniteGros($produit, $quantite, $typeLigne);

                // ON NE DÉCRÉMENTE PLUS ICI, ON VÉRIFIE JUSTE
                if (!$this->stockService->aSuffisamment($produit, $magasin, $quantiteStock)) {
                    throw new \DomainException(sprintf('Stock insuffisant pour "%s".', $produit->getCategorie()));
                }

                $ligne = new LigneVente();
                $ligne->setProduit($produit);
                $ligne->setQuantite($quantite);
                $ligne->setType($typeLigne);
                $ligne->setPrixUnitaire($prixUnitaire);
                $ligne->setPrixAchatUnitaire($produit->getPrixAchat());
                $vente->addLigne($ligne);

                $total = bcadd($total, bcmul($quantite, $prixUnitaire, 2), 2);
            }

            $vente->setMontantTotal($total);

            $errors = $this->validator->validate($vente);
            if (count($errors) > 0) {
                throw new \DomainException((string) $errors);
            }

            $this->em->persist($vente);
            $this->em->flush();

            return $vente;
        });
    }

    public function marquerLivree(Vente $vente): void
    {
        if ($vente->getStatut() !== StatutVente::PAYEE) {
            throw new \DomainException('Seule une vente payée peut être marquée comme livrée.');
        }

        $this->em->wrapInTransaction(function () use ($vente) {
            foreach ($vente->getLignes() as $ligne) {
                $quantiteStock = $this->convertirEnUniteGros($ligne->getProduit(), $ligne->getQuantite(), $ligne->getType());

                // Sécurité ultime avant de décrémenter
                if (!$this->stockService->aSuffisamment($ligne->getProduit(), $vente->getMagasin(), $quantiteStock)) {
                    throw new \DomainException(sprintf('Stock insuffisant pour livrer "%s".', $ligne->getProduit()->getCategorie()));
                }

                $this->stockService->decrementer(
                    $ligne->getProduit(),
                    $vente->getMagasin(),
                    $quantiteStock,
                    TypeMouvementStock::SORTIE,
                    'vente_livraison',
                    $vente->getId(),
                );
            }

            $vente->setStatut(StatutVente::LIVREE);
            $this->em->flush();
        });
    }

    public function annuler(Vente $vente): void
    {
        if ($vente->getStatut() !== StatutVente::PAYEE) {
            throw new \DomainException('Seule une vente payée, pas encore livrée, peut être annulée.');
        }

        // Le stock n'a jamais été décrémenté, on ne fait que changer le statut
        $vente->setStatut(StatutVente::ANNULEE);
        $this->em->flush();
    }



     public function encaisser(Vente $vente): void
    {
        if ($vente->getStatut() !== StatutVente::COMMANDEE) {
            throw new \DomainException('Seule une commande peut être encaissée.');
        }
        $vente->setStatut(StatutVente::PAYEE);
        $this->em->flush();
    }

    public function modifier(Vente $vente, array $lignesPayload): Vente
    {
    if ($vente->getStatut() === StatutVente::LIVREE) {
            throw new \DomainException('Seule une vente, pas encore livrée, peut être modifiée.');
        }
        if (empty($lignesPayload)) {
            throw new \DomainException('Une vente doit contenir au moins une ligne.');
        }

        return $this->em->wrapInTransaction(function () use ($vente, $lignesPayload) {
            foreach ($vente->getLignes()->toArray() as $ancienneLigne) {
                $vente->removeLigne($ancienneLigne);
            }

            $total = '0.00';

            foreach ($lignesPayload as $ligneData) {
                $produit = $this->em->getRepository(Produit::class)->find($ligneData['produitId'] ?? '');
                if (!$produit) {
                    throw new \DomainException(sprintf('Produit "%s" introuvable.', $ligneData['produitId'] ?? '?'));
                }

                $quantite = (string) ($ligneData['quantite'] ?? '0');
                $prixUnitaire = (string) ($ligneData['prixUnitaire'] ?? '0');
                $typeLigne = isset($ligneData['type']) ? TypeVente::tryFrom($ligneData['type']) ?? $vente->getType() : $vente->getType();

                if (bccomp($quantite, '0', 3) <= 0) {
                    throw new \DomainException(sprintf('Quantité invalide pour "%s".', $produit->getCategorie()));
                }

                $quantiteStock = $this->convertirEnUniteGros($produit, $quantite, $typeLigne);

                if (!$this->stockService->aSuffisamment($produit, $vente->getMagasin(), $quantiteStock)) {
                    throw new \DomainException(sprintf('Stock insuffisant pour "%s".', $produit->getCategorie()));
                }

                $ligne = new LigneVente();
                $ligne->setProduit($produit);
                $ligne->setQuantite($quantite);
                $ligne->setType($typeLigne);
                $ligne->setPrixUnitaire($prixUnitaire);
                $ligne->setPrixAchatUnitaire($produit->getPrixAchat());
                $vente->addLigne($ligne);

                $total = bcadd($total, bcmul($quantite, $prixUnitaire, 2), 2);
            }

            $vente->setMontantTotal($total);

            $errors = $this->validator->validate($vente);
            if (count($errors) > 0) {
                throw new \DomainException((string) $errors);
            }

            $this->em->flush();

            return $vente;
        });
    }

    public function convertirEnUniteGros(Produit $produit, string $quantite, TypeVente $type): string
    {
        if ($type === TypeVente::GROS) {
            return $quantite;
        }

        $equivalence = $produit->getEquivalence();
        if ($equivalence < 1) {
            throw new \DomainException(sprintf('Équivalence invalide pour "%s".', $produit->getNom()));
        }

        return bcdiv($quantite, (string) $equivalence, 3);
    }


}
