<?php

declare(strict_types=1);

namespace App\Dto\User;

use App\Entity\User;
use Symfony\Component\Uid\Uuid;

/**
 * DTO expose sur /api/me : ne contient JAMAIS le mot de passe,
 * contrairement a une serialisation naive de l'entite User.
 * Voir cahier des charges, section 9, point 2.
 */
final class MeOutput
{
    public Uuid $id;
    public string $email;
    public string $nom;
    public ?string $telephone = null;
    public ?string $prenom = null;

    /** @var string[] */
    public array $roles;
    public ?array $magasin = null;

    public static function fromEntity(User $user): self
    {
        $dto = new self();
        $dto->id = $user->getId();
        $dto->email = $user->getEmail();
        $dto->nom = $user->getNom();
        $dto->roles = $user->getRoles();
        $dto->telephone = $user->getTelephone();
        $dto->prenom = $user->getPrenom();
        if ($user->getMagasin()) {
            $dto->magasin = [
                'id' => (string) $user->getMagasin()->getId(),
                'nom' => $user->getMagasin()->getNom(),
                'telephone' => $user->getMagasin()->getTelephone(),
                'adresse' => $user->getMagasin()->getAdresse(),
                'type' => $user->getMagasin()->getType()->value,
            ];
        }

        return $dto;
    }
}
