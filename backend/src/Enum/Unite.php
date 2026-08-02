<?php

declare(strict_types=1);

namespace App\Enum;

enum Unite: string
{
    case KG = 'kg';
    case CARTON = 'carton';
    case PIECE = 'piece';
    case SACHET = 'sachet';
}
