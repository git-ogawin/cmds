<?php

declare(strict_types=1);

namespace App\Service;

use Symfony\Component\Mailer\MailerInterface;
use Symfony\Component\Mime\Address;
use Symfony\Component\Mime\Email;

final class ContactMailer
{
    public function __construct(
        private readonly MailerInterface $mailer,
        private readonly string $expediteur,
        private readonly string $contactDestinataire,
    ) {
    }

    public function envoyer(string $nom, string $email, string $telephone, string $message): void
    {
        $html = sprintf(
            '<div style="font-family: sans-serif;"><h2>Nouveau message de contact</h2><p><strong>Nom :</strong> %s</p><p><strong>Email :</strong> %s</p>%s<p><strong>Message :</strong></p><p>%s</p></div>',
            htmlspecialchars($nom, ENT_QUOTES, 'UTF-8'),
            htmlspecialchars($email, ENT_QUOTES, 'UTF-8'),
            $telephone !== '' ? sprintf('<p><strong>Téléphone :</strong> %s</p>', htmlspecialchars($telephone, ENT_QUOTES, 'UTF-8')) : '',
            nl2br(htmlspecialchars($message, ENT_QUOTES, 'UTF-8')),
        );

        $courriel = (new Email())
            ->from(new Address($this->expediteur, 'CMDS Sarl — Formulaire de contact'))
            ->to($this->contactDestinataire)
            ->replyTo(new Address($email, $nom))
            ->subject(sprintf('Nouveau message de %s', $nom))
            ->html($html);

        $this->mailer->send($courriel);
    }
}
