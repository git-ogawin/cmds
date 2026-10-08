<?php

declare(strict_types=1);

namespace App\Enum;

enum CausePerte: string
{
    case PERIME = 'perime';
    case RUPTURE_CHAINE_FROID = 'rupture_chaine_froid';
    case INCIDENT_TRANSPORT = 'incident_transport';
    case DEFECTUEUX = 'defectueux';
    case AUTRE = 'autre';

    public function label(): string
    {
        return match ($this) {
            self::PERIME => 'Produit périmé',
            self::RUPTURE_CHAINE_FROID => 'Rupture de la chaîne du froid',
            self::INCIDENT_TRANSPORT => 'Incident de transport',
            self::DEFECTUEUX => 'Produit défectueux',
            self::AUTRE => 'Autre',
        };
    }
}
