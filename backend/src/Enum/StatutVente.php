<?php

declare(strict_types=1);

namespace App\Enum;

enum StatutVente: string
{
    case COMMANDEE = 'commandee';
    case PAYEE = 'payee';
    case LIVREE = 'livree';
    case ANNULEE = 'annulee';
    case INCIDENT = 'incident';
}
