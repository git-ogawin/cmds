<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Livraison;
use App\Entity\User;
use App\Enum\CompanyInfo;
use App\Enum\TypeMagasin;
use App\Repository\UserRepository;
use Symfony\Component\Mailer\MailerInterface;
use Symfony\Component\Mime\Address;
use Symfony\Component\Mime\Email;

final class IncidentMailer
{
    public function __construct(
        private readonly MailerInterface $mailer,
        private readonly UserRepository $users,
        private readonly string $expediteur,
    ) {
    }

    /**
     * Notifie les responsables lorsqu'un incident
     * est déclaré pendant une tournée.
     *
     * Destinataires :
     * - administrateurs actifs ;
     * - gérant(s) actif(s) du magasin central ;
     * - adresse officielle de l'entreprise.
     */
    public function envoyerIncident(Livraison $livraison): void
    {
        $destinataires = $this->collecterDestinataires();

        if ($destinataires === []) {
            return;
        }

        $chauffeur = $livraison->getChauffeur();
        $vehicule = $livraison->getVehicule();

        $dateIncident = $livraison->getDateIncident();

        if ($dateIncident) {
            $dateIncident = $dateIncident
                ->setTimezone(
                    new \DateTimeZone('Africa/Porto-Novo')
                )
                ->format('d/m/Y H:i');
        } else {
            $dateIncident = 'Date inconnue';
        }

        $nomChauffeur = trim(
            $chauffeur->getPrenom()
            . ' '
            . $chauffeur->getNom()
        );

        $immatriculation =
            $vehicule->getImmatriculation();

        $type = $livraison->getIncidentType()
            ?: 'Non précisé';

        $description = $livraison->getIncidentDescription()
            ?: 'Aucune description fournie.';

        $referenceLivraison = (string) $livraison->getId();

        $transfertsHtml = '';

        foreach ($livraison->getTransferts() as $transfert) {
            $source = $transfert
                ->getMagasinSource()
                ->getNom();

            $destination = $transfert
                ->getMagasinDestination()
                ->getNom();

            $transfertsHtml .= sprintf(
                '
                <tr>
                    <td style="padding:8px;border-bottom:1px solid #e2e8f0;">
                        %s
                    </td>
                    <td style="padding:8px;border-bottom:1px solid #e2e8f0;text-align:center;">
                        →
                    </td>
                    <td style="padding:8px;border-bottom:1px solid #e2e8f0;">
                        %s
                    </td>
                </tr>
                ',
                $this->e($source),
                $this->e($destination),
            );
        }

        if ($transfertsHtml === '') {
            $transfertsHtml = '
                <tr>
                    <td
                        colspan="3"
                        style="padding:10px;color:#64748b;"
                    >
                        Aucun transfert associé.
                    </td>
                </tr>
            ';
        }

        $nomSociete = $this->e(
            CompanyInfo::NOM
        );

        $adresse = $this->e(
            CompanyInfo::ADRESSE
        );

        $telephone = $this->e(
            CompanyInfo::TELEPHONE
        );

        $emailEntreprise = $this->e(
            CompanyInfo::EMAIL
        );

        $ifu = $this->e(
            CompanyInfo::IFU
        );

        $subject = sprintf(
            '🚨 Incident tournée - %s - %s',
            $type,
            $immatriculation
        );

        $html = <<<HTML
<!DOCTYPE html>
<html lang="fr">

<head>
    <meta charset="UTF-8">

    <title>
        Incident de livraison
    </title>
</head>

<body
    style="
        margin:0;
        padding:0;
        background:#f8fafc;
        font-family:Arial,sans-serif;
        color:#172033;
    "
>

<div
    style="
        max-width:680px;
        margin:30px auto;
        background:#ffffff;
        border:1px solid #e2e8f0;
        border-radius:16px;
        overflow:hidden;
    "
>

    <!-- HEADER -->

    <div
        style="
            padding:25px 30px;
            background:#172033;
            color:#ffffff;
        "
    >

        <div
            style="
                font-size:11px;
                letter-spacing:1.5px;
                text-transform:uppercase;
                opacity:.75;
            "
        >
            {$nomSociete}
        </div>

        <h1
            style="
                margin:8px 0 0;
                font-size:24px;
            "
        >
            🚨 Incident de tournée
        </h1>

    </div>

    <!-- INTRODUCTION -->

    <div style="padding:30px;">

        <div
            style="
                background:#fff7ed;
                border:1px solid #fed7aa;
                border-radius:12px;
                padding:18px;
                color:#9a3412;
                margin-bottom:25px;
            "
        >

            <strong>
                Un incident a été signalé pendant une livraison.
            </strong>

            <div
                style="
                    margin-top:7px;
                    font-size:13px;
                "
            >
                Une intervention ou une décision peut être nécessaire.
            </div>

        </div>

        <!-- INFORMATIONS -->

        <h2
            style="
                margin:0 0 14px;
                font-size:16px;
            "
        >
            Informations de la tournée
        </h2>

        <table
            style="
                width:100%;
                border-collapse:collapse;
                margin-bottom:25px;
            "
        >

            <tr>
                <td
                    style="
                        padding:8px 0;
                        color:#64748b;
                        width:160px;
                    "
                >
                    Référence
                </td>

                <td
                    style="
                        padding:8px 0;
                        font-weight:bold;
                    "
                >
                    {$this->e($referenceLivraison)}
                </td>
            </tr>

            <tr>
                <td
                    style="
                        padding:8px 0;
                        color:#64748b;
                    "
                >
                    Chauffeur
                </td>

                <td
                    style="
                        padding:8px 0;
                        font-weight:bold;
                    "
                >
                    {$this->e($nomChauffeur)}
                </td>
            </tr>

            <tr>
                <td
                    style="
                        padding:8px 0;
                        color:#64748b;
                    "
                >
                    Véhicule
                </td>

                <td
                    style="
                        padding:8px 0;
                        font-weight:bold;
                    "
                >
                    {$this->e($immatriculation)}
                </td>
            </tr>

            <tr>
                <td
                    style="
                        padding:8px 0;
                        color:#64748b;
                    "
                >
                    Date de l'incident
                </td>

                <td
                    style="
                        padding:8px 0;
                        font-weight:bold;
                    "
                >
                    {$this->e($dateIncident)}
                </td>
            </tr>

        </table>

        <!-- INCIDENT -->

        <h2
            style="
                margin:0 0 14px;
                font-size:16px;
            "
        >
            Détails de l'incident
        </h2>

        <div
            style="
                border:1px solid #fecaca;
                background:#fef2f2;
                border-radius:12px;
                padding:18px;
                margin-bottom:25px;
            "
        >

            <div
                style="
                    color:#64748b;
                    font-size:12px;
                    margin-bottom:5px;
                "
            >
                Type
            </div>

            <div
                style="
                    font-size:16px;
                    font-weight:bold;
                    color:#991b1b;
                    margin-bottom:15px;
                "
            >
                {$this->e($type)}
            </div>

            <div
                style="
                    color:#64748b;
                    font-size:12px;
                    margin-bottom:5px;
                "
            >
                Description
            </div>

            <div
                style="
                    white-space:pre-wrap;
                    line-height:1.6;
                    color:#334155;
                "
            >
                {$this->e($description)}
            </div>

        </div>

        <!-- TRANSFERTS -->

        <h2
            style="
                margin:0 0 14px;
                font-size:16px;
            "
        >
            Itinéraire de la tournée
        </h2>

        <table
            style="
                width:100%;
                border-collapse:collapse;
                border:1px solid #e2e8f0;
                border-radius:10px;
            "
        >

            <thead>

                <tr
                    style="
                        background:#f8fafc;
                    "
                >

                    <th
                        style="
                            padding:8px;
                            text-align:left;
                            font-size:12px;
                        "
                    >
                        Source
                    </th>

                    <th
                        style="
                            padding:8px;
                            text-align:center;
                            width:40px;
                        "
                    >
                    </th>

                    <th
                        style="
                            padding:8px;
                            text-align:left;
                            font-size:12px;
                        "
                    >
                        Destination
                    </th>

                </tr>

            </thead>

            <tbody>
                {$transfertsHtml}
            </tbody>

        </table>

    </div>

    <!-- FOOTER -->

    <div
        style="
            border-top:1px solid #e2e8f0;
            padding:20px 30px;
            background:#f8fafc;
            color:#64748b;
            font-size:12px;
            line-height:1.6;
        "
    >

        <strong style="color:#172033;">
            {$nomSociete}
        </strong>
        <br>

        {$adresse}
        <br>

        {$telephone}
        <br>

        {$emailEntreprise}
        <br>

        IFU : {$ifu}

    </div>

</div>

</body>
</html>
HTML;

        $email = (new Email())
            ->from(
                new Address(
                    $this->expediteur,
                    CompanyInfo::NOM
                )
            )
            ->bcc(
                ...array_map(
                    static fn (string $email) =>
                        new Address($email),
                    $destinataires
                )
            )
            ->subject($subject)
            ->html($html);

        $this->mailer->send($email);
    }

    /**
     * @return list<string>
     */
    private function collecterDestinataires(): array
    {
        $destinataires = [];

        /*
         * =========================================================
         * ADMINISTRATEURS ACTIFS
         * =========================================================
         */

        $utilisateurs = $this->users
            ->createQueryBuilder('u')
            ->andWhere('u.actif = :actif')
            ->setParameter('actif', true)
            ->getQuery()
            ->getResult();

        foreach ($utilisateurs as $user) {
            if (
                !$user instanceof User
                || !$user->getEmail()
            ) {
                continue;
            }

            $roles = $user->getRoles();

            $estAdmin =
                in_array(
                    'ROLE_ADMIN',
                    $roles,
                    true
                );

            /*
             * =====================================================
             * GERANT DU MAGASIN CENTRAL
             * =====================================================
             */

            $estGerantCentral =
                in_array(
                    'ROLE_GERANT',
                    $roles,
                    true
                )
                && $user
                    ->getMagasin()
                    ?->getType()
                    === TypeMagasin::CENTRAL;

            if (
                $estAdmin
                || $estGerantCentral
            ) {
                $destinataires[] =
                    strtolower(
                        trim($user->getEmail())
                    );
            }
        }

        /*
         * =========================================================
         * EMAIL OFFICIEL DE L'ENTREPRISE
         * =========================================================
         */

        $destinataires[] =
            strtolower(
                trim(CompanyInfo::EMAIL)
            );

        /*
         * Déduplication
         */

        return array_values(
            array_unique(
                array_filter(
                    $destinataires
                )
            )
        );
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
