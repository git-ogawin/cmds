<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Magasin;
use App\Entity\User;
use App\Repository\MagasinRepository;
use App\Security\UserPasswordManager;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\String\ByteString;
use Symfony\Component\Validator\Validator\ValidatorInterface;

final class UserManagementService
{
    private const ROLES_NECESSITANT_MAGASIN = [
        'ROLE_GERANT',
        'ROLE_CAISSIER',
        'ROLE_VENDEUR',
    ];

    private const ROLES_SANS_MAGASIN = [
        'ROLE_ADMIN',
        'ROLE_CHAUFFEUR',
        'ROLE_COMPTABLE',
    ];

    public function __construct(
        private readonly EntityManagerInterface $em,
        private readonly MagasinRepository $magasins,
        private readonly ValidatorInterface $validator,
        private readonly UserPasswordManager $passwordManager,
        private readonly PasswordResetService $passwordReset,
        private readonly UserMailer $mailer,
    ) {
    }

    public function creer(array $payload): User
    {
        $roles = $this->validerRoles($payload['roles'] ?? []);

        $magasin = $this->resoudreMagasin(
            $roles,
            $payload['magasinId'] ?? null
        );

        $email = mb_strtolower(
            trim((string) ($payload['email'] ?? ''))
        );

        if ($email === '') {
            throw new \DomainException(
                'Une adresse e-mail est obligatoire.'
            );
        }

        $user = new User();

        $user
            ->setEmail($email)
            ->setNom((string) ($payload['nom'] ?? ''))
            ->setPrenom((string) ($payload['prenom'] ?? ''))
            ->setTelephone(
                !empty($payload['telephone'])
                    ? (string) $payload['telephone']
                    : null
            )
            ->setRoles($roles)
            ->setMagasin($magasin)
            ->setActif(true);

        $this->validerUtilisateur($user);

        /*
         * Mot de passe temporaire.
         *
         * IMPORTANT :
         * le mot de passe n'est jamais renvoyé
         * dans la réponse HTTP.
         */
        $motDePasseTemporaire =
            ByteString::fromRandom(16)->toString();

        $this->passwordManager->setPlainPassword(
            $user,
            $motDePasseTemporaire
        );

        $this->validerUtilisateur($user);

        $this->em->persist($user);
        $this->em->flush();

        /*
         * Création du token après que l'utilisateur
         * possède déjà son identifiant.
         */
        $token = $this->passwordReset->genererToken($user);

        /*
         * Envoi du mail.
         */
        $this->mailer->envoyerBienvenue(
            $user,
            $motDePasseTemporaire,
            $token
        );

        return $user;
    }

    public function modifier(User $user, array $payload): User
    {
        if (array_key_exists('nom', $payload)) {
            $user->setNom((string) $payload['nom']);
        }

        if (array_key_exists('prenom', $payload)) {
            $user->setPrenom((string) $payload['prenom']);
        }

        if (array_key_exists('telephone', $payload)) {
            $user->setTelephone(
                !empty($payload['telephone'])
                    ? (string) $payload['telephone']
                    : null
            );
        }

        if (array_key_exists('roles', $payload)) {
            $roles = $this->validerRoles($payload['roles']);

            $magasin = $this->resoudreMagasin(
                $roles,
                $payload['magasinId'] ?? null
            );

            $user
                ->setRoles($roles)
                ->setMagasin($magasin);
        }

        $this->validerUtilisateur($user);

        $this->em->flush();

        return $user;
    }

    public function definirActif(User $user, bool $actif): void
    {
        $user->setActif($actif);

        $this->em->flush();
    }

    private function validerUtilisateur(User $user): void
    {
        $errors = $this->validator->validate($user);

        if (count($errors) > 0) {
            $messages = [];

            foreach ($errors as $error) {
                $messages[] = sprintf(
                    '%s : %s',
                    $error->getPropertyPath(),
                    $error->getMessage()
                );
            }

            throw new \DomainException(
                implode(' ', $messages)
            );
        }
    }

    /**
     * @return string[]
     */
    private function validerRoles(mixed $roles): array
    {
        if (!is_array($roles) || empty($roles)) {
            throw new \DomainException(
                'Au moins un rôle est requis.'
            );
        }

        foreach ($roles as $role) {
            if (
                !is_string($role) ||
                !in_array(
                    $role,
                    User::ASSIGNABLE_ROLES,
                    true
                )
            ) {
                throw new \DomainException(
                    sprintf(
                        'Rôle "%s" invalide.',
                        is_string($role) ? $role : '?'
                    )
                );
            }
        }

        return array_values(array_unique($roles));
    }

    private function resoudreMagasin(
        array $roles,
        mixed $magasinId
    ): ?Magasin {
        $necessiteMagasin =
            (bool) array_intersect(
                $roles,
                self::ROLES_NECESSITANT_MAGASIN
            );

        if ($necessiteMagasin && !$magasinId) {
            throw new \DomainException(
                'Un magasin est obligatoire pour ce rôle.'
            );
        }

        if (
            !$necessiteMagasin &&
            $magasinId
        ) {
            throw new \DomainException(
                'Ce rôle ne doit pas être associé à un magasin.'
            );
        }

        if (!$magasinId) {
            return null;
        }

        $magasin = $this->magasins->find($magasinId);

        if (!$magasin) {
            throw new \DomainException(
                'Magasin introuvable.'
            );
        }

        return $magasin;
    }
}
