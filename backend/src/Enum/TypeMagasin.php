<?php

declare(strict_types=1);

namespace App\Enum;

enum TypeMagasin: string
{
    case CENTRAL = 'entrepot_central';
    case POINT_DE_VENTE = 'point_de_vente';
}
