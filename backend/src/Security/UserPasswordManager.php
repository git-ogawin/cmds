<?php

declare(strict_types=1);

namespace App\Security;

use App\Entity\User;
use InvalidArgumentException;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

final readonly class UserPasswordManager
{
    private const MINIMUM_PASSWORD_LENGTH = 12;
    private const MAXIMUM_PASSWORD_LENGTH = 255;

    public function __construct(
        private UserPasswordHasherInterface $passwordHasher,
    ) {
    }

    public function setPlainPassword(
        User $user,
        string $plainPassword,
    ): void {
        $plainPassword = trim($plainPassword);

        if ($plainPassword === '') {
            throw new InvalidArgumentException(
                'Le mot de passe ne peut pas être vide.'
            );
        }

        if (mb_strlen($plainPassword) < self::MINIMUM_PASSWORD_LENGTH) {
            throw new InvalidArgumentException(
                sprintf(
                    'Le mot de passe doit contenir au moins %d caractères.',
                    self::MINIMUM_PASSWORD_LENGTH,
                )
            );
        }

        if (mb_strlen($plainPassword) > self::MAXIMUM_PASSWORD_LENGTH) {
            throw new InvalidArgumentException(
                sprintf(
                    'Le mot de passe ne peut pas dépasser %d caractères.',
                    self::MAXIMUM_PASSWORD_LENGTH,
                )
            );
        }

        $user->setPasswordHash(
            $this->passwordHasher->hashPassword(
                $user,
                $plainPassword
            )
        );
    }
}
