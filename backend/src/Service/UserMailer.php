<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\User;
use Symfony\Component\Mailer\MailerInterface;
use Symfony\Component\Mime\Address;
use Symfony\Component\Mime\Email;

final class UserMailer
{
    public function __construct(
        private readonly MailerInterface $mailer,
        private readonly string $frontendUrl,
        private readonly string $expediteur,
    ) {
    }

    public function envoyerCodeConnexion(
    User $user,
    string $code
): void {
    $prenom = $this->e($user->getPrenom());
    $code = $this->e($code);

    $html = <<<HTML
    <!DOCTYPE html>
    <html lang="fr">
    <head>
        <meta charset="UTF-8">
        <title>Code de vérification CMDS</title>
    </head>
    <body style="margin:0;background:#f8fafc;font-family:Arial,sans-serif;">
        <div style="max-width:560px;margin:40px auto;background:#ffffff;border-radius:12px;padding:32px;border:1px solid #e2e8f0;">

            <h2 style="color:#0f172a;">
                Vérification de votre connexion
            </h2>

            <p style="color:#475569;line-height:1.6;">
                Bonjour {$prenom},
            </p>

            <p style="color:#475569;line-height:1.6;">
                Une vérification de sécurité est nécessaire
                pour accéder à votre compte CMDS Sarl.
            </p>

            <div style="background:#f1f5f9;border-radius:10px;padding:24px;text-align:center;margin:24px 0;">
                <p style="color:#475569;margin-top:0;">
                    Votre code de vérification
                </p>

                <strong style="font-size:32px;letter-spacing:8px;color:#0f172a;">
                    {$code}
                </strong>
            </div>

            <div style="background:#fff7ed;border-radius:8px;padding:16px;color:#9a3412;line-height:1.6;">
                <strong>Important :</strong>
                ce code est valable pendant 10 minutes et ne peut être utilisé qu'une seule fois.
            </div>

            <p style="color:#475569;line-height:1.6;margin-top:24px;">
                Ne communiquez jamais ce code à une autre personne.
            </p>

            <p style="color:#64748b;line-height:1.6;">
                Si vous n'êtes pas à l'origine de cette tentative de connexion,
                veuillez contacter votre administrateur.
            </p>

            <hr style="border:0;border-top:1px solid #e2e8f0;margin:30px 0;">

            <p style="font-size:12px;color:#94a3b8;">
                CMDS Sarl — IFU : 3202465734332
            </p>
        </div>
    </body>
    </html>
    HTML;

    $email = (new Email())
        ->from(
            new Address(
                $this->expediteur,
                'CMDS Sarl'
            )
        )
        ->to(
            new Address(
                $user->getEmail(),
                trim($user->getPrenom() . ' ' . $user->getNom())
            )
        )
        ->subject('Votre code de vérification CMDS')
        ->html($html);

    $this->mailer->send($email);
}

    public function envoyerBienvenue(
        User $user,
        string $motDePasseTemporaire,
        string $tokenReinitialisation,
    ): void {
        $lienConnexion = sprintf(
            '%s/login?email=%s',
            rtrim($this->frontendUrl, '/'),
            urlencode($user->getEmail())
        );

        $lienProfil = sprintf(
            '%s/nouveau-mot-de-passe/%s',
            rtrim($this->frontendUrl, '/'),
            rawurlencode($tokenReinitialisation)
        );

        $prenom = $this->e($user->getPrenom());
        $emailUtilisateur = $this->e($user->getEmail());
        $motDePasse = $this->e($motDePasseTemporaire);

        $html = <<<HTML
        <!DOCTYPE html>
        <html lang="fr">
        <head>
            <meta charset="UTF-8">
            <title>Bienvenue sur CMDS Sarl</title>
        </head>
        <body style="margin:0;background:#f8fafc;font-family:Arial,sans-serif;">
            <div style="max-width:560px;margin:40px auto;background:#ffffff;border-radius:12px;padding:32px;border:1px solid #e2e8f0;">

                <h2 style="margin-top:0;color:#0f172a;">
                    Bienvenue {$prenom} !
                </h2>

                <p style="color:#475569;line-height:1.6;">
                    Votre compte CMDS Sarl vient d'être créé.
                </p>

                <div style="background:#f8fafc;border-radius:8px;padding:20px;margin:24px 0;">
                    <strong>Identifiants de connexion</strong>

                    <p style="margin-bottom:8px;">
                        Email : {$emailUtilisateur}
                    </p>

                    <p>
                        Mot de passe temporaire :
                        <code style="background:#e2e8f0;padding:4px 8px;border-radius:4px;">
                            {$motDePasse}
                        </code>
                    </p>
                </div>

                <p style="text-align:center;margin:30px 0;">
                    <a href="{$lienConnexion}"
                       style="background:#0f172a;color:#ffffff;padding:13px 24px;border-radius:8px;text-decoration:none;font-weight:bold;">
                        Se connecter
                    </a>
                </p>

                <p style="color:#475569;line-height:1.6;">
                    Pour votre sécurité, nous vous recommandons de modifier
                    votre mot de passe dès votre première connexion.
                </p>

                <p>
                    <a href="{$lienProfil}">
                        Modifier mon mot de passe
                    </a>
                </p>

                <hr style="border:0;border-top:1px solid #e2e8f0;margin:30px 0;">

                <p style="font-size:12px;color:#94a3b8;">
                    Si vous n'êtes pas à l'origine de cette création,
                    veuillez contacter votre administrateur.
                </p>

                <p style="font-size:12px;color:#94a3b8;">
                    IFU : 3202465734332
                </p>
            </div>
        </body>
        </html>
        HTML;

        $email = (new Email())
            ->from(
                new Address(
                    $this->expediteur,
                    'CMDS Sarl'
                )
            )
            ->to(
                new Address(
                    $user->getEmail(),
                    trim(
                        $user->getPrenom()
                        . ' '
                        . $user->getNom()
                    )
                )
            )
            ->subject('Votre compte CMDS Sarl a été créé')
            ->html($html);

        $this->mailer->send($email);
    }

    public function envoyerReinitialisation(
        User $user,
        string $token,
    ): void {
        $lien = sprintf(
            '%s/nouveau-mot-de-passe/%s',
            rtrim($this->frontendUrl, '/'),
            rawurlencode($token)
        );

        $prenom = $this->e($user->getPrenom());

        $html = <<<HTML
        <!DOCTYPE html>
        <html lang="fr">
        <head>
            <meta charset="UTF-8">
            <title>Réinitialisation de votre mot de passe</title>
        </head>
        <body style="margin:0;background:#f8fafc;font-family:Arial,sans-serif;">
            <div style="max-width:560px;margin:40px auto;background:#ffffff;border-radius:12px;padding:32px;border:1px solid #e2e8f0;">

                <h2 style="margin-top:0;color:#0f172a;">
                    Réinitialisation du mot de passe
                </h2>

                <p style="color:#475569;line-height:1.6;">
                    Bonjour {$prenom},
                </p>

                <p style="color:#475569;line-height:1.6;">
                    Une demande de réinitialisation de votre mot de passe
                    CMDS Sarl vient d'être effectuée.
                </p>

                <p style="text-align:center;margin:30px 0;">
                    <a href="{$lien}"
                       style="background:#0f172a;color:#ffffff;padding:13px 24px;border-radius:8px;text-decoration:none;font-weight:bold;">
                        Choisir un nouveau mot de passe
                    </a>
                </p>

                <div style="background:#fff7ed;border-radius:8px;padding:16px;color:#9a3412;">
                    <strong>Important :</strong>
                    ce lien est valable pendant 1 heure et ne peut être utilisé qu'une seule fois.
                </div>

                <p style="color:#64748b;line-height:1.6;">
                    Si vous n'êtes pas à l'origine de cette demande,
                    vous pouvez simplement ignorer cet email.
                </p>

                <hr style="border:0;border-top:1px solid #e2e8f0;margin:30px 0;">

                <p style="font-size:12px;color:#94a3b8;">
                    CMDS Sarl — IFU : 3202465734332
                </p>
            </div>
        </body>
        </html>
        HTML;

        $email = (new Email())
            ->from(
                new Address(
                    $this->expediteur,
                    'CMDS Sarl'
                )
            )
            ->to(
                new Address(
                    $user->getEmail(),
                    trim(
                        $user->getPrenom()
                        . ' '
                        . $user->getNom()
                    )
                )
            )
            ->subject('Réinitialisation de votre mot de passe')
            ->html($html);

        $this->mailer->send($email);
    }

    public function envoyerConfirmationReinitialisation(
        User $user,
    ): void {
        $prenom = $this->e($user->getPrenom());

        $html = <<<HTML
        <!DOCTYPE html>
        <html lang="fr">
        <head>
            <meta charset="UTF-8">
            <title>Mot de passe modifié</title>
        </head>
        <body style="margin:0;background:#f8fafc;font-family:Arial,sans-serif;">
            <div style="max-width:560px;margin:40px auto;background:#ffffff;border-radius:12px;padding:32px;border:1px solid #e2e8f0;">

                <h2 style="color:#0f172a;">
                    Mot de passe modifié
                </h2>

                <p style="color:#475569;line-height:1.6;">
                    Bonjour {$prenom},
                </p>

                <p style="color:#475569;line-height:1.6;">
                    Votre mot de passe CMDS Sarl vient d'être modifié avec succès.
                </p>

                <div style="background:#f0fdf4;color:#166534;padding:16px;border-radius:8px;margin:24px 0;">
                    Votre compte est maintenant protégé avec votre nouveau mot de passe.
                </div>

                <p style="color:#64748b;line-height:1.6;">
                    Si vous n'êtes pas à l'origine de cette modification,
                    contactez immédiatement votre administrateur.
                </p>

                <hr style="border:0;border-top:1px solid #e2e8f0;margin:30px 0;">

                <p style="font-size:12px;color:#94a3b8;">
                    CMDS Sarl — IFU : 3202465734332
                </p>
            </div>
        </body>
        </html>
        HTML;

        $email = (new Email())
            ->from(
                new Address(
                    $this->expediteur,
                    'CMDS Sarl'
                )
            )
            ->to(
                new Address(
                    $user->getEmail(),
                    trim(
                        $user->getPrenom()
                        . ' '
                        . $user->getNom()
                    )
                )
            )
            ->subject('Votre mot de passe a été modifié')
            ->html($html);

        $this->mailer->send($email);
    }

    private function e(string $value): string
    {
        return htmlspecialchars(
            $value,
            ENT_QUOTES | ENT_SUBSTITUTE,
            'UTF-8'
        );
    }
}
