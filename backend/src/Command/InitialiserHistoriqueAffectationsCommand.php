<?php

declare(strict_types=1);

namespace App\Command;

use App\Entity\User;
use App\Entity\UserAssignmentHistory;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\Console\Style\SymfonyStyle;

#[AsCommand(
    name: 'app:user-assignment-history:init',
    description: 'Initialise l’historique des affectations des utilisateurs existants.'
)]
final class InitialiserHistoriqueAffectationsCommand extends Command
{
    public function __construct(
        private readonly EntityManagerInterface $em
    ) {
        parent::__construct();
    }

    protected function execute(
        InputInterface $input,
        OutputInterface $output
    ): int {
        $io = new SymfonyStyle($input, $output);

        $utilisateurs = $this->em
            ->getRepository(User::class)
            ->findAll();

        $historiques = $this->em
            ->getRepository(UserAssignmentHistory::class)
            ->findAll();

        // Identifier les utilisateurs possédant déjà un historique.
        $dejaInitialises = [];

        foreach ($historiques as $historique) {
            $id = $historique->getUser()
                ->getId()
                ->toRfc4122();

            $dejaInitialises[$id] = true;
        }

        $dateInitialisation = new \DateTimeImmutable();

        $initialises = 0;
        $ignores = 0;

        $connexion = $this->em->getConnection();

        $connexion->beginTransaction();

        try {
            foreach ($utilisateurs as $utilisateur) {
                $id = $utilisateur->getId()->toRfc4122();

                if (isset($dejaInitialises[$id])) {
                    $ignores++;
                    continue;
                }

                $historique = new UserAssignmentHistory(
                    $utilisateur,
                    $utilisateur->getAssignableRoles(),
                    $utilisateur->getMagasin(),
                    $dateInitialisation,
                    null,
                    'Initialisation de l’historique'
                );

                $this->em->persist($historique);

                $initialises++;
            }

            $this->em->flush();
            $connexion->commit();
        } catch (\Throwable $exception) {
            $connexion->rollBack();

            throw $exception;
        }

        $io->success(sprintf(
            '%d historique(s) initialisé(s). %d utilisateur(s) déjà traité(s).',
            $initialises,
            $ignores
        ));

        return Command::SUCCESS;
    }
}