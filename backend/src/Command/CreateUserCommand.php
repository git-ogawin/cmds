<?php

declare(strict_types=1);

namespace App\Command;

use App\Entity\User;
use App\Repository\UserRepository;
use App\Security\UserPasswordManager;
use Doctrine\ORM\EntityManagerInterface;
use InvalidArgumentException;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputArgument;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\Console\Style\SymfonyStyle;
use Symfony\Component\Validator\Validator\ValidatorInterface;

#[AsCommand(
    name: 'app:user:create',
    description: 'Crée un utilisateur local.'
)]
final class CreateUserCommand extends Command
{
    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly UserRepository $userRepository,
        private readonly UserPasswordManager $passwordManager,
        private readonly ValidatorInterface $validator,
    ) {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this
            ->addArgument(
                'email',
                InputArgument::REQUIRED,
                'Adresse e-mail de connexion.'
            )
            ->addArgument(
                'prenom',
                InputArgument::OPTIONAL,
                'Prénom de l’utilisateur.'
            )
            ->addArgument(
                'nom',
                InputArgument::OPTIONAL,
                'Nom de famille de l’utilisateur.'
            )
            ->addArgument(
                'telephone',
                InputArgument::OPTIONAL,
                'Numéro de téléphone (ex: 0196030405)'
            )
            ->addOption(
                'role',
                null,
                InputOption::VALUE_REQUIRED | InputOption::VALUE_IS_ARRAY,
                'Rôle à attribuer. Répète l’option pour plusieurs rôles.'
            )
            ->addOption(
                'password',
                null,
                InputOption::VALUE_REQUIRED,
                'Mot de passe. Sans cette option, il est demandé de façon masquée.'
            );
    }

    protected function execute(
        InputInterface $input,
        OutputInterface $output
    ): int {
        $io = new SymfonyStyle($input, $output);

        $email = trim(
            (string) $input->getArgument('email')
        );

        $prenom = trim(
            (string) $input->getArgument('prenom')
        );

        $nom = trim(
            (string) $input->getArgument('nom')
        );

        $telephone = trim(
            (string) $input->getArgument('telephone')
        );

        /*
         * Une chaîne vide devient null.
         */
        $telephone = $telephone !== ''
            ? $telephone
            : null;

        $user = (new User())
            ->setEmail($email)
            ->setPrenom($prenom)
            ->setNom($nom)
            ->setTelephone($telephone);

        try {
            $user->setRoles(
                $input->getOption('role')
            );
        } catch (InvalidArgumentException $exception) {
            $io->error($exception->getMessage());

            return Command::INVALID;
        }

        if (
            $this->userRepository->findOneBy([
                'email' => $user->getEmail(),
            ]) instanceof User
        ) {
            $io->error(
                'Cette adresse e-mail est déjà utilisée.'
            );

            return Command::FAILURE;
        }

        $password = $input->getOption('password');

        if (!is_string($password) || trim($password) === '') {
            if (!$input->isInteractive()) {
                $io->error(
                    'Utilise --password en mode non interactif.'
                );

                return Command::INVALID;
            }

            $password = (string) $io->askHidden(
                'Mot de passe (12 caractères minimum)'
            );
        }

        try {
            $this->passwordManager->setPlainPassword(
                $user,
                $password
            );
        } catch (InvalidArgumentException $exception) {
            $io->error(
                $exception->getMessage()
            );

            return Command::INVALID;
        }

        $violations = $this->validator->validate($user);

        if (count($violations) > 0) {
            foreach ($violations as $violation) {
                $io->error(
                    sprintf(
                        '%s : %s',
                        $violation->getPropertyPath(),
                        $violation->getMessage()
                    )
                );
            }

            return Command::INVALID;
        }

        try {
            $this->entityManager->persist($user);
            $this->entityManager->flush();
        } catch (\Throwable $e) {
            $io->error(
                'Impossible de créer l’utilisateur.'
            );

            return Command::FAILURE;
        }

        $io->success(
            sprintf(
                'Utilisateur %s créé avec succès.',
                $user->getEmail()
            )
        );

        return Command::SUCCESS;
    }
}
