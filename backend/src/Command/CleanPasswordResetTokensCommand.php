<?php

declare(strict_types=1);

namespace App\Command;

use App\Service\PasswordResetService;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\Console\Style\SymfonyStyle;

#[AsCommand(
    name: 'app:password-reset:cleanup',
    description: 'Supprime les tokens de réinitialisation expirés ou déjà utilisés.'
)]
final class CleanPasswordResetTokensCommand extends Command
{
    public function __construct(
        private readonly PasswordResetService $passwordResetService,
    ) {
        parent::__construct();
    }

    protected function execute(
        InputInterface $input,
        OutputInterface $output
    ): int {
        $io = new SymfonyStyle($input, $output);

        $count = $this->passwordResetService
            ->nettoyerTokens();

        $io->success(
            sprintf(
                '%d token(s) de réinitialisation supprimé(s).',
                $count
            )
        );

        return Command::SUCCESS;
    }
}
