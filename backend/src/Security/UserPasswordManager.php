<?php

declare(strict_types=1);

namespace App\Security;

use App\Entity\User;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

final readonly class UserPasswordManager
{
    private const MINIMUM_PASSWORD_LENGTH = 12;

    public function __construct(private UserPasswordHasherInterface $passwordHasher)
    {
    }

    public function setPlainPassword(User $user, string $plainPassword): void
    {
        if (strlen($plainPassword) < self::MINIMUM_PASSWORD_LENGTH) {
            throw new \InvalidArgumentException(sprintf(
                'Le mot de passe doit contenir au moins %d caractères.',
                self::MINIMUM_PASSWORD_LENGTH,
            ));
        }

        $user->setPasswordHash($this->passwordHasher->hashPassword($user, $plainPassword));
    }
}
