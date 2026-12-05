<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\LoginVerification;
use App\Entity\User;
use App\Repository\LoginVerificationRepository;
use DateTimeImmutable;
use Doctrine\DBAL\LockMode;
use Doctrine\ORM\EntityManagerInterface;
use DomainException;
use RuntimeException;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

final class LoginVerificationService
{
    private const DELAI_RENVOI_SECONDES = 60;

    public function __construct(
        private readonly EntityManagerInterface $em,
        private readonly LoginVerificationRepository $verifications,
        private readonly UserMailer $mailer,

        #[Autowire('%env(LOGIN_CODE_SECRET)%')]
        private readonly string $secret,
    ) {
        if (strlen($this->secret) < 32) {
            throw new RuntimeException(
                'La clé LOGIN_CODE_SECRET doit contenir au moins 32 caractères.'
            );
        }
    }

    /**
     * Détermine si une vérification par email est nécessaire.
     */
    public function doitVerifierParEmail(User $user): bool
    {
        $now = new DateTimeImmutable();

        $derniereVerification =
            $user->getLastEmailVerificationAt();

        // Première connexion ou aucune vérification enregistrée.
        if ($derniereVerification === null) {
            return true;
        }

        // Une nouvelle vérification est nécessaire au changement de mois.
        if (
            $derniereVerification->format('Y-m')
            !== $now->format('Y-m')
        ) {
            return true;
        }

        $derniereConnexion = $user->getLastLoginAt();

        // Aucun historique de connexion.
        if ($derniereConnexion === null) {
            return true;
        }

        // Plus de sept jours sans connexion.
        return $derniereConnexion < $now->modify('-7 days');
    }

    /**
     * Enregistre une connexion qui ne nécessite pas de code.
     */
    public function enregistrerConnexionSansCode(User $user): void
    {
        $user->setLastLoginAt(new DateTimeImmutable());

        $this->em->flush();
    }

    /**
     * Crée une nouvelle demande et envoie le code.
     *
     * Retourne le challenge token destiné au frontend.
     */
    public function demarrer(User $user): string
    {
        $now = new DateTimeImmutable();

        $code = $this->genererCode();

        // Jeton aléatoire permettant d'identifier la demande.
        $challengeToken = bin2hex(random_bytes(32));

        $challengeHash = hash('sha256', $challengeToken);

        $verification = new LoginVerification(
            $user,
            $challengeHash,
            $this->calculerEmpreinte($code),
            $now
        );

        // Invalider les anciennes demandes de cet utilisateur.
        $this->em->wrapInTransaction(function () use (
            $user,
            $now,
            $verification
        ): void {
            $this->verifications->invaliderDemandesEnCours(
                $user,
                $now
            );

            $this->em->persist($verification);
        });

        // Le mail est envoyé après l'enregistrement en base.
        try {
            $this->mailer->envoyerCodeConnexion(
                $user,
                $code
            );
        } catch (\Throwable $e) {
            $verification->invalider(new DateTimeImmutable());

            $this->em->flush();

            throw new RuntimeException(
                'Impossible d’envoyer le code de vérification. Réessayez ultérieurement.',
                0,
                $e
            );
        }

        return $challengeToken;
    }

    /**
     * Renvoie un nouveau code pour une demande existante.
     */
    public function renvoyer(string $challengeToken): void
    {
        $challengeToken = trim($challengeToken);

        if ($challengeToken === '') {
            throw new DomainException(
                'Demande de vérification invalide ou expirée.'
            );
        }

        $challengeHash = hash('sha256', $challengeToken);

        $code = $this->genererCode();

        $now = new DateTimeImmutable();

        $verification = null;

        // Verrouiller la demande pour éviter deux renvois simultanés.
        $this->em->wrapInTransaction(function () use (
            $challengeHash,
            $now,
            &$verification,
            &$code
        ): void {
            $verification = $this->verifications->trouverParChallenge(
                $challengeHash
            );

            if (!$verification) {
                throw new DomainException(
                    'Demande de vérification invalide ou expirée.'
                );
            }

            $this->em->refresh(
                $verification,
                LockMode::PESSIMISTIC_WRITE
            );

            if (
                $verification->getUsedAt() !== null ||
                $verification->getInvalidatedAt() !== null ||
                $verification->getTentatives() >= LoginVerification::MAX_TENTATIVES
            ) {
                throw new DomainException(
                    'Cette demande de vérification n’est plus utilisable.'
                );
            }

            $prochainRenvoi = $verification->getSentAt()->modify(
                '+' . self::DELAI_RENVOI_SECONDES . ' seconds'
            );

            if ($now < $prochainRenvoi) {
                throw new DomainException(
                    'Veuillez attendre 60 secondes avant de demander un nouveau code.'
                );
            }

            $verification->remplacerCode(
                $this->calculerEmpreinte($code),
                $now
            );
        });

                if (!$verification instanceof LoginVerification) {
            throw new DomainException(
                'Demande de vérification introuvable.'
            );
        }

        try {
            $this->mailer->envoyerCodeConnexion(
                $verification->getUser(),
                $code
            );
        } catch (\Throwable $e) {
            $verification->invalider(new DateTimeImmutable());

            $this->em->flush();

            throw new RuntimeException(
                'Impossible de renvoyer le code de vérification.',
                0,
                $e
            );
        }
    }

    /**
     * Vérifie le code et retourne l'utilisateur si la validation réussit.
     */
    public function verifier(
        string $challengeToken,
        string $codeSaisi
    ): User {
        $challengeToken = trim($challengeToken);
        $codeSaisi = trim($codeSaisi);

        if ($challengeToken === '') {
            throw new DomainException(
                'Code invalide ou expiré.'
            );
        }

        $challengeHash = hash('sha256', $challengeToken);

        $now = new DateTimeImmutable();

        $user = $this->em->wrapInTransaction(function () use (
            $challengeHash,
            $codeSaisi,
            $now
        ): ?User {
            $verification = $this->verifications->trouverParChallenge(
                $challengeHash
            );

            if (!$verification) {
                return null;
            }

            // Verrouiller et relire l'état actuel de la demande.
            $this->em->refresh(
                $verification,
                LockMode::PESSIMISTIC_WRITE
            );

            if (!$verification->estUtilisable($now)) {
                return null;
            }

            $formatValide = preg_match(
                '/^[0-9]{6}$/',
                $codeSaisi
            ) === 1;

            $empreinteValide = $formatValide
                && hash_equals(
                    $verification->getCodeHash(),
                    $this->calculerEmpreinte($codeSaisi)
                );

            if (!$empreinteValide) {
                $verification->enregistrerEchec($now);

                $this->em->flush();

                return null;
            }

            $user = $verification->getUser();

            // Un compte désactivé ne peut pas terminer l'authentification.
            if (!$user->isActif()) {
                $verification->invalider($now);

                $this->em->flush();

                return null;
            }

            // Le code est consommé définitivement.
            $verification->marquerUtilise($now);

            $user
                ->setLastEmailVerificationAt($now)
                ->setLastLoginAt($now);

            return $user;
        });

        if (!$user) {
            throw new DomainException(
                'Code incorrect, expiré ou demande de vérification non valide.'
            );
        }

        return $user;
    }

    /**
     * Génère un code numérique à six chiffres.
     */
    private function genererCode(): string
    {
        return sprintf(
            '%06d',
            random_int(0, 999999)
        );
    }

    /**
     * Calcule l'empreinte HMAC-SHA-256 du code.
     */
    private function calculerEmpreinte(string $code): string
    {
        return hash_hmac(
            'sha256',
            $code,
            $this->secret
        );
    }
}
