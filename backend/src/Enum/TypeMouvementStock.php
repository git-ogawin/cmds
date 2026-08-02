<?php

declare(strict_types=1);

namespace App\Enum;

enum TypeMouvementStock: string
{
    case ENTREE = 'entree';
    case SORTIE = 'sortie';
    case PERTE = 'perte';
    case TRANSFERT_SORTANT = 'transfert_sortant';
    case TRANSFERT_ENTRANT = 'transfert_entrant';
}
