<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Magasin;
use App\Entity\Vente;
use Doctrine\ORM\EntityManagerInterface;

/**
 * Genere un numero de vente lisible, ex: CE-20240721-00001.
 * Le compteur est global (tous magasins confondus) mais quotidien (remis à zéro chaque jour).
 */
class NumeroGeneratorService
{
    public function __construct(private readonly EntityManagerInterface $em)
    {
    }

    // On injecte le Magasin en paramètre pour récupérer ses initiales
    public function generer(Magasin $magasin): string
    {
        $aujourdHui = new \DateTimeImmutable('today');

        // On prend les 2 premières lettres du nom du magasin en majuscules (ex: "CE" pour Central)
        $prefixe = strtoupper(substr(preg_replace('/[^A-Za-z]/', '', $magasin->getNom()), 0, 2));
        if (empty($prefixe)) {
            $prefixe = 'CMD'; // Sécurité si le nom du magasin est bizarre
        }

        // COMPTEUR GLOBAL QUOTIDIEN : On compte TOUTES les ventes d'aujourd'hui, tous magasins confondus
        $count = (int) $this->em->createQueryBuilder()
            ->select('COUNT(v.id)')
            ->from(Vente::class, 'v')
            ->where('v.date BETWEEN :debut AND :fin')
            ->setParameter('debut', $aujourdHui->format('Y-m-d 00:00:00'))
            ->setParameter('fin', $aujourdHui->format('Y-m-d 23:59:59'))
            ->getQuery()
            ->getSingleScalarResult();

        // Format final : CE-20240721-00001 (5 chiffres)
        return sprintf('%s-%s-%05d', $prefixe, $aujourdHui->format('Ymd'), $count + 1);
    }
}
