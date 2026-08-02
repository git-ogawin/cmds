<?php

declare(strict_types=1);

namespace App\Enum;

enum StatutTransfert: string
{
    case EN_PREPARATION = 'en_preparation';
    case EN_ROUTE = 'en_route';
    case LIVRE = 'livre';
    case ANNULE = 'annule';
}
