<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Magasin;
use App\Entity\User;
use App\Entity\UserAssignmentHistory;
use App\Repository\MagasinRepository;
use App\Security\UserPasswordManager;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\String\ByteString;
use App\Repository\UserRepository;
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
        private readonly UserRepository $users,
        private readonly ValidatorInterface $validator,
        private readonly UserPasswordManager $passwordManager,
        private readonly PasswordResetService $passwordReset,
        private readonly UserMailer $mailer,
    ) {
    }

    private function verifierGerantActifDisponible(
    array $roles,
    ?Magasin $magasin,
    ?User $utilisateurActuel = null
): void {
    // Cette règle concerne uniquement les gérants.
    if (
        !$magasin ||
        !in_array('ROLE_GERANT', $roles, true)
    ) {
        return;
    }

    // Récupérer les utilisateurs actifs de ce magasin.
    $utilisateursActifs = $this->users->findBy([
        'magasin' => $magasin,
        'actif' => true,
    ]);

    foreach ($utilisateursActifs as $autreUtilisateur) {
        // Ignorer l'utilisateur qu'on est en train de modifier.
        if (
            $utilisateurActuel &&
            $autreUtilisateur->getId()->equals(
                $utilisateurActuel->getId()
            )
        ) {
            continue;
        }

        if (
            in_array(
                'ROLE_GERANT',
              $autreUtilisateur->getAssignableRoles(),
                true
            )
        ) {
            throw new \DomainException(
                sprintf(
                    'Le magasin "%s" possède déjà un gérant actif. Désactivez son compte avant de nommer un nouveau gérant.',
                    $magasin->getNom()
                )
            );
        }
    }
}

    public function creer(
    array $payload,
    ?User $modifiePar = null
): User {
    $roles = $this->validerRoles($payload['roles'] ?? []);

    $magasin = $this->resoudreMagasin(
        $roles,
        $payload['magasinId'] ?? null
    );

    $this->verifierGerantActifDisponible(
        $roles,
        $magasin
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

    $motDePasseTemporaire = ByteString::fromRandom(16)->toString();

    $this->passwordManager->setPlainPassword(
        $user,
        $motDePasseTemporaire
    );

    $this->validerUtilisateur($user);

    // Première affectation professionnelle.
    $historique = new UserAssignmentHistory(
        $user,
        $roles,
        $magasin,
        new \DateTimeImmutable(),
        $modifiePar,
        'Création de l’utilisateur'
    );

    // L'utilisateur et son historique sont enregistrés ensemble.
    $this->em->persist($user);
    $this->em->persist($historique);
    $this->em->flush();

    // Création du token après l'enregistrement de l'utilisateur.
    $token = $this->passwordReset->genererToken($user);

    $this->mailer->envoyerBienvenue(
        $user,
        $motDePasseTemporaire,
        $token
    );

    return $user;
}

   public function modifier(
    User $user,
    array $payload,
    ?User $modifiePar = null
): User {
    // Conserver l'ancienne affectation avant toute modification.
    $anciensRoles = $user->getAssignableRoles();
    $ancienMagasin = $user->getMagasin();

    $nouveauxRoles = $anciensRoles;
    $nouveauMagasin = $ancienMagasin;

    // Résoudre la nouvelle affectation si elle est concernée.
    if (
        array_key_exists('roles', $payload) ||
        array_key_exists('magasinId', $payload)
    ) {
        $nouveauxRoles = array_key_exists('roles', $payload)
            ? $this->validerRoles($payload['roles'])
            : $anciensRoles;

        $magasinId = array_key_exists('magasinId', $payload)
            ? $payload['magasinId']
            : $ancienMagasin?->getId();

        $nouveauMagasin = $this->resoudreMagasin(
            $nouveauxRoles,
            $magasinId
        );

        if ($user->isActif()) {
            $this->verifierGerantActifDisponible(
                $nouveauxRoles,
                $nouveauMagasin,
                $user
            );
        }
    }

    // Comparaison des rôles indépendamment de leur ordre.
    $rolesAnciensTries = $anciensRoles;
    $rolesNouveauxTries = $nouveauxRoles;

    sort($rolesAnciensTries);
    sort($rolesNouveauxTries);

    // Comparaison des magasins par identifiant.
    $ancienMagasinId = $ancienMagasin
        ? (string) $ancienMagasin->getId()
        : null;

    $nouveauMagasinId = $nouveauMagasin
        ? (string) $nouveauMagasin->getId()
        : null;

    $affectationModifiee =
        $rolesAnciensTries !== $rolesNouveauxTries ||
        $ancienMagasinId !== $nouveauMagasinId;

    // Informations personnelles.
    if (array_key_exists('nom', $payload)) {
        $user->setNom((string) $payload['nom']);
    }

    if (array_key_exists('prenom', $payload)) {
        $user->setPrenom((string) $payload['prenom']);
    }

    if (array_key_exists('email', $payload)) {
        $user->setEmail((string) $payload['email']);
    }

    if (array_key_exists('telephone', $payload)) {
        $user->setTelephone(
            !empty($payload['telephone'])
                ? (string) $payload['telephone']
                : null
        );
    }

    // Modifier les rôles et le magasin sur l'utilisateur.
    if (
        array_key_exists('roles', $payload) ||
        array_key_exists('magasinId', $payload)
    ) {
        $user
            ->setRoles($nouveauxRoles)
            ->setMagasin($nouveauMagasin);
    }

    $this->validerUtilisateur($user);

    // Créer une nouvelle période uniquement si l'affectation change.
    if ($affectationModifiee) {
        $historiqueRepository = $this->em->getRepository(
            UserAssignmentHistory::class
        );

        $affectationActuelle = $historiqueRepository->findOneBy([
            'user' => $user,
            'dateFin' => null,
        ]);

        if (!$affectationActuelle) {
            throw new \DomainException(
                'Aucune affectation actuelle trouvée dans l’historique. Modification impossible.'
            );
        }

        $dateModification = new \DateTimeImmutable();

        // Clôturer l'ancienne période.
        $affectationActuelle->setDateFin($dateModification);

        // Ouvrir la nouvelle période.
        $nouvelleAffectation = new UserAssignmentHistory(
            $user,
            $nouveauxRoles,
            $nouveauMagasin,
            $dateModification,
            $modifiePar,
            'Modification de l’affectation'
        );

        $this->em->persist($nouvelleAffectation);
    }

    // Enregistrer les changements ensemble.
    $this->em->flush();

    return $user;
}


    public function definirActif(User $user, bool $actif): void
{
    if (
        $actif &&
       in_array('ROLE_GERANT', $user->getAssignableRoles(), true)
    ) {
        $this->verifierGerantActifDisponible(
            $user->getAssignableRoles(),
            $user->getMagasin(),
            $user
        );
    }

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
