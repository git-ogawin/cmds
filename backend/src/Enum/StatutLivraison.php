<?php

declare(strict_types=1);

namespace App\Enum;

enum StatutLivraison: string
{
    case EN_PREPARATION = 'en_preparation';
    case EN_ROUTE = 'en_route';
    case LIVREE = 'livree';
    case INCIDENT = 'incident';
}
