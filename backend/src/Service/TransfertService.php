<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\LigneTransfert;
use App\Entity\Magasin;
use App\Entity\Produit;
use App\Entity\Transfert;
use App\Enum\StatutTransfert;
use App\Enum\TypeMouvementStock;
use Doctrine\ORM\EntityManagerInterface;

/**
 * Cycle de vie d'un transfert :
 *
 *   creer()              -> EN_PREPARATION, stock SOURCE decremente immediatement
 *                           (la marchandise est reputee avoir quitte le magasin :
 *                           on ne peut plus la vendre depuis la source)
 *   confirmerReception()  -> LIVRE, stock DESTINATION incremente seulement
 *                           maintenant (jamais avant : la destination ne recoit
 *                           le stock qu'une fois la reception physique confirmee)
 *   annuler()             -> ANNULE, stock restitue a la SOURCE (le transfert
 *                           n'a jamais ete recu, la marchandise n'a nulle part
 *                           d'autre ou aller)
 */
class TransfertService
{
    public function __construct(
        private readonly EntityManagerInterface $em,
        private readonly StockService $stockService,
    ) {
    }

    /**
     * @param array<array{produitId: string, quantite: string}> $lignes
     */
    public function creer(Magasin $magasinSource, Magasin $magasinDestination, array $lignes): Transfert
    {
        if (empty($lignes)) {
            throw new \DomainException('Un transfert doit contenir au moins une ligne.');
        }

        if ($magasinSource->getId()->equals($magasinDestination->getId())) {
            throw new \DomainException('Le magasin source et destination doivent être différents.');
        }

        return $this->em->wrapInTransaction(function () use ($magasinSource, $magasinDestination, $lignes) {
            $transfert = new Transfert();
            $transfert->setMagasinSource($magasinSource);
            $transfert->setMagasinDestination($magasinDestination);
            $transfert->setStatut(StatutTransfert::EN_PREPARATION);

            foreach ($lignes as $ligneData) {
                $produit = $this->em->getRepository(Produit::class)->find($ligneData['produitId'] ?? '');
                if (!$produit) {
                    throw new \DomainException(sprintf('Produit "%s" introuvable.', $ligneData['produitId'] ?? '?'));
                }

                $quantite = (string) $ligneData['quantite'];
                if (bccomp($quantite, '0', 3) <= 0) {
                    throw new \DomainException(sprintf('Quantité invalide pour "%s".', $produit->getNom()));
                }

                // Seule la source bouge a la creation : la marchandise est
                // consideree comme sortie du magasin des la preparation du
                // transfert, meme si elle n'est pas encore arrivee ailleurs.
                // Empeche de vendre un produit deja charge pour un autre magasin.
                $this->stockService->decrementer(
                    $produit,
                    $magasinSource,
                    $quantite,
                    TypeMouvementStock::TRANSFERT_SORTANT,
                    'transfert',
                    $transfert->getId(),
                );

                $ligne = new LigneTransfert();
                $ligne->setProduit($produit);
                $ligne->setQuantite($quantite);
                $transfert->addLigne($ligne);
            }

            $this->em->persist($transfert);
            $this->em->flush();

            return $transfert;
        });
    }

    public function confirmerReception(Transfert $transfert): void
    {
        if (!in_array($transfert->getStatut(), [StatutTransfert::EN_PREPARATION, StatutTransfert::EN_ROUTE], true)) {
            throw new \DomainException('Seul un transfert en préparation ou en route peut être confirmé comme reçu.');
        }

        $this->em->wrapInTransaction(function () use ($transfert) {
            foreach ($transfert->getLignes() as $ligne) {
                $this->stockService->incrementer(
                    $ligne->getProduit(),
                    $transfert->getMagasinDestination(),
                    $ligne->getQuantite(),
                    TypeMouvementStock::TRANSFERT_ENTRANT,
                    'transfert',
                    $transfert->getId(),
                );
            }

            $transfert->setStatut(StatutTransfert::LIVRE);
            $this->em->flush();
        });
    }

   public function annuler(
    Transfert $transfert
): void {
    /*
     * =========================================================
     * VALIDATION DU STATUT
     * =========================================================
     */

    if (
        $transfert->getStatut()
        === StatutTransfert::LIVRE
    ) {
        throw new \DomainException(
            'Un transfert déjà livré ne peut plus être annulé.'
        );
    }

    if (
        $transfert->getStatut()
        === StatutTransfert::ANNULE
    ) {
        throw new \DomainException(
            'Ce transfert est déjà annulé.'
        );
    }

    /*
     * =========================================================
     * SÉCURITÉ MÉTIER
     * =========================================================
     *
     * Un transfert qui appartient à une livraison
     * doit être géré par la livraison.
     */
    if ($transfert->getLivraison() !== null) {
        throw new \DomainException(
            'Ce transfert est affecté à une livraison et ne peut plus être annulé directement.'
        );
    }

    /*
     * Seuls ces statuts peuvent revenir au magasin source.
     */
    if (
        !in_array(
            $transfert->getStatut(),
            [
                StatutTransfert::EN_PREPARATION,
                StatutTransfert::EN_ROUTE,
            ],
            true
        )
    ) {
        throw new \DomainException(
            sprintf(
                'Le transfert ne peut pas être annulé depuis le statut "%s".',
                $transfert->getStatut()->value
            )
        );
    }

    /*
     * =========================================================
     * TRANSACTION
     * =========================================================
     */
    $this->em->wrapInTransaction(
        function () use ($transfert): void {
            foreach (
                $transfert->getLignes()
                as $ligne
            ) {
                $quantite = (string) $ligne->getQuantite();

                if (
                    bccomp(
                        $quantite,
                        '0',
                        3
                    ) <= 0
                ) {
                    throw new \DomainException(
                        sprintf(
                            'Quantité invalide pour "%s".',
                            $ligne
                                ->getProduit()
                                ->getNom()
                        )
                    );
                }

                /*
                 * =================================================
                 * RESTITUTION DU STOCK
                 * =================================================
                 *
                 * La même quantité qui a été retirée
                 * lors de la création est rendue au
                 * magasin source.
                 */
                $this->stockService->incrementer(
                    $ligne->getProduit(),
                    $transfert->getMagasinSource(),
                    $quantite,
                    TypeMouvementStock::ENTREE,
                    'transfert_annule',
                    $transfert->getId(),
                );
            }

            /*
             * =================================================
             * CHANGEMENT DE STATUT
             * =================================================
             */
            $transfert->setStatut(
                StatutTransfert::ANNULE
            );

            $this->em->flush();
        }
    );
}
}
