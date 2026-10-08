<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\PasswordResetToken;
use App\Entity\User;
use App\Repository\PasswordResetTokenRepository;
use App\Repository\UserRepository;
use App\Security\UserPasswordManager;
use Doctrine\ORM\EntityManagerInterface;
use DomainException;
use Psr\Log\LoggerInterface;
use Symfony\Component\String\ByteString;

final class PasswordResetService
{
    private const DUREE_VALIDITE = '+1 hour';

    public function __construct(
        private readonly EntityManagerInterface $em,
        private readonly UserRepository $users,
        private readonly PasswordResetTokenRepository $resetTokens,
        private readonly UserPasswordManager $passwordManager,
        private readonly UserMailer $mailer,
        private readonly LoggerInterface $logger,
    ) {
    }

    /**
     * Génère un token en clair.
     *
     * Le token en clair n'est jamais enregistré en base.
     * Seul son hash SHA-256 est conservé.
     */
    public function genererToken(User $user): string
    {
        /*
         * Un seul lien de récupération doit être actif.
         */
        $this->resetTokens->invaliderPourUtilisateur($user);

        $token = ByteString::fromRandom(32)->toString();

        $reset = new PasswordResetToken();

        $reset
            ->setUser($user)
            ->setTokenHash(hash('sha256', $token))
            ->setExpiresAt(
                new \DateTimeImmutable(self::DUREE_VALIDITE)
            );

        $this->em->persist($reset);
        $this->em->flush();

        return $token;
    }

    public function demanderPourEmail(string $email): void
    {
        $email = mb_strtolower(trim($email));

        if ($email === '') {
            return;
        }

        $user = $this->users->findOneBy([
            'email' => $email,
        ]);

        /*
         * Ne jamais révéler si l'adresse existe.
         */
        if (!$user) {
            return;
        }

        /*
         * Un utilisateur désactivé ne doit pas pouvoir
         * demander une réinitialisation.
         */
        if (!$user->isActif()) {
            return;
        }

        try {
            $token = $this->genererToken($user);

            $this->mailer->envoyerReinitialisation(
                $user,
                $token
            );
        } catch (\Throwable $e) {
            /*
             * On log l'erreur côté serveur mais on ne la révèle
             * jamais à l'utilisateur.
             */
            $this->logger->error(
                'Erreur lors de l’envoi du mail de réinitialisation.',
                [
                    'user_id' => (string) $user->getId(),
                    'exception' => $e,
                ]
            );
        }
    }

    public function reinitialiser(
        string $token,
        string $nouveauMotDePasse,
    ): void {
        $token = trim($token);

        if ($token === '') {
            throw new DomainException(
                'Lien invalide ou expiré.'
            );
        }

        $tokenHash = hash('sha256', $token);

        $reset = $this->resetTokens->findOneBy([
            'tokenHash' => $tokenHash,
            'utilise' => false,
        ]);

        if (!$reset) {
            throw new DomainException(
                'Lien invalide ou expiré.'
            );
        }

        if ($reset->estExpire()) {
            throw new DomainException(
                'Lien invalide ou expiré.'
            );
        }

        $user = $reset->getUser();

        if (!$user->isActif()) {
            throw new DomainException(
                'Ce compte n’est plus actif.'
            );
        }

        /*
         * Transaction :
         * changement de mot de passe + invalidation du token
         * doivent réussir ensemble.
         */
        $this->em->wrapInTransaction(function () use (
            $reset,
            $user,
            $nouveauMotDePasse,
        ): void {
            try {
                $this->passwordManager->setPlainPassword(
                    $user,
                    $nouveauMotDePasse
                );
            } catch (\InvalidArgumentException $e) {
                throw new DomainException(
                    $e->getMessage(),
                    0,
                    $e
                );
            }

            $reset->setUtilise(true);

            $this->em->persist($user);
            $this->em->persist($reset);
        });

        /*
         * Le mail de confirmation est envoyé après le changement.
         */
        try {
            $this->mailer->envoyerConfirmationReinitialisation($user);
        } catch (\Throwable $e) {
            $this->logger->warning(
                'Le mot de passe a été changé mais le mail de confirmation n’a pas pu être envoyé.',
                [
                    'user_id' => (string) $user->getId(),
                    'exception' => $e,
                ]
            );
        }
    }

    /**
     * Nettoyage des anciens tokens.
     */
    public function nettoyerTokens(): int
    {
        return $this->resetTokens->supprimerAnciensTokens();
    }
}
