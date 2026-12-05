
import { useEffect, useMemo, useState } from 'react';

import { useAuth } from '@/auth/useAuth';
import { utilisateursApi } from '@/api/utilisateurs';

import { UserHistoryModal } from '../components/UserHistoryModal';
import { MagasinHistoryModal } from '@/features/magasins/components/MagasinHistoryModal';

import { ActionMenu } from '@/components/shared/ActionMenu';
import { Pagination } from '@/components/shared/Pagination';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import {
  AlertCircle,
  Building2,
  BriefcaseBusiness,
  Filter,
  History,
  Loader2,
  RefreshCw,
  Search,
  Store,
  Users,
  UserRound,
  X,
} from 'lucide-react';

const PAGE_SIZE = 12;

const ROLE_LABELS = {
  ROLE_ADMIN: 'Administrateur',
  ROLE_GERANT: 'Gérant',
  ROLE_CAISSIER: 'Caissier',
  ROLE_VENDEUR: 'Vendeur',
  ROLE_CHAUFFEUR: 'Chauffeur',
  ROLE_COMPTABLE: 'Comptable',
};

function getRoleLabel(role) {
  return ROLE_LABELS[role] ?? role;
}

function getInitiales(user) {
  const prenom = (user?.prenom ?? '').trim();
  const nom = (user?.nom ?? '').trim();

  return `${prenom.charAt(0)}${nom.charAt(0)}`.toUpperCase() || 'U';
}

function getRoleClass(role) {
  switch (role) {
    case 'ROLE_ADMIN':
      return 'border-destructive/30 bg-destructive/10 text-destructive';

    case 'ROLE_GERANT':
      return 'border-primary/30 bg-primary/10 text-primary';

    case 'ROLE_CAISSIER':
      return 'border-success/30 bg-success/10 text-success';

    case 'ROLE_CHAUFFEUR':
      return 'border-warning/30 bg-warning/10 text-warning';

    default:
      return 'border-border bg-muted text-muted-foreground';
  }
}

function StatistiqueCard({ titre, valeur, description, icon: Icon }) {
  return (
    <Card className="rounded-2xl shadow-sm">
      <CardContent className="flex items-center justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground sm:text-sm">
            {titre}
          </p>

          <p className="mt-1 text-2xl font-bold tabular-nums sm:text-3xl">
            {valeur}
          </p>

          <p className="mt-1 truncate text-xs text-muted-foreground">
            {description}
          </p>
        </div>

        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary sm:h-12 sm:w-12">
          <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
        </div>
      </CardContent>
    </Card>
  );
}

export default function AnnuairePage() {
  const { token, user: currentUser } = useAuth();

  const [utilisateurs, setUtilisateurs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [magasinFilter, setMagasinFilter] = useState('');

  const [page, setPage] = useState(1);

  const [utilisateurHistorique, setUtilisateurHistorique] =
    useState(null);

  const [magasinHistorique, setMagasinHistorique] =
    useState(null);

  // =========================================================
  // CHARGEMENT DE L'ANNUAIRE
  // =========================================================

  useEffect(() => {
    let cancelled = false;

    async function chargerAnnuaire() {
      setLoading(true);
      setError(null);

      try {
        const data = await utilisateursApi.annuaire(token);

        if (!cancelled) {
          setUtilisateurs(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err?.message ||
              "Impossible de charger l'annuaire du personnel."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    chargerAnnuaire();

    return () => {
      cancelled = true;
    };
  }, [token, refreshKey]);

  // =========================================================
  // DROITS DE CONSULTATION
  // =========================================================

  const rolesCourants = currentUser?.roles ?? [];

  const estAdmin = rolesCourants.includes('ROLE_ADMIN');

  const estGerant = rolesCourants.includes('ROLE_GERANT');

  const estGerantCentral =
    estGerant &&
    currentUser?.magasin?.type === 'entrepot_central';

  const peutVoirTousLesHistoriques =
    estAdmin || estGerantCentral;

  function peutVoirHistoriqueMagasin(magasin) {
    if (peutVoirTousLesHistoriques) return true;

    return (
      estGerant &&
      currentUser?.magasin?.id &&
      magasin?.id === currentUser.magasin.id
    );
  }

  function peutVoirHistoriqueUtilisateur(utilisateur) {
    if (peutVoirTousLesHistoriques) return true;

    if (
      currentUser?.id &&
      currentUser.id === utilisateur.id
    ) {
      return true;
    }

    return (
      estGerant &&
      currentUser?.magasin?.id &&
      utilisateur?.magasin?.id === currentUser.magasin.id
    );
  }

  // =========================================================
  // MAGASINS DISPONIBLES
  // =========================================================

  const magasins = useMemo(() => {
    const map = new Map();

    utilisateurs.forEach((user) => {
      if (user.magasin?.id && user.magasin?.nom) {
        map.set(user.magasin.id, user.magasin);
      }
    });

    return Array.from(map.values()).sort((a, b) =>
      a.nom.localeCompare(b.nom, 'fr-FR')
    );
  }, [utilisateurs]);

  // =========================================================
  // STATISTIQUES
  // =========================================================

  const statistiques = useMemo(() => {
    const roles = new Set();

    utilisateurs.forEach((user) => {
      (user.roles ?? []).forEach((role) => roles.add(role));
    });

    return {
      total: utilisateurs.length,
      magasins: magasins.length,
      roles: roles.size,
      sansMagasin: utilisateurs.filter(
        (user) => !user.magasin?.id
      ).length,
    };
  }, [utilisateurs, magasins]);

  // =========================================================
  // FILTRES ET RECHERCHE
  // =========================================================

  const utilisateursFiltres = useMemo(() => {
    const terme = search.trim().toLowerCase();

    return utilisateurs
      .filter((user) => {
        const texte = [
          user.prenom,
          user.nom,
          user.magasin?.nom,
          ...(user.roles ?? []).map(getRoleLabel),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        if (terme && !texte.includes(terme)) {
          return false;
        }

        if (
          roleFilter &&
          !user.roles?.includes(roleFilter)
        ) {
          return false;
        }

        if (
          magasinFilter &&
          user.magasin?.id !== magasinFilter
        ) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        const magasinA = a.magasin?.nom ?? 'Sans magasin';
        const magasinB = b.magasin?.nom ?? 'Sans magasin';

        const comparaisonMagasin = magasinA.localeCompare(
          magasinB,
          'fr-FR'
        );

        if (comparaisonMagasin !== 0) {
          return comparaisonMagasin;
        }

        return `${a.nom} ${a.prenom}`.localeCompare(
          `${b.nom} ${b.prenom}`,
          'fr-FR'
        );
      });
  }, [
    utilisateurs,
    search,
    roleFilter,
    magasinFilter,
  ]);

  useEffect(() => {
    setPage(1);
  }, [search, roleFilter, magasinFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(utilisateursFiltres.length / PAGE_SIZE)
  );

  const pageCourante = Math.min(page, totalPages);

  const utilisateursPagines = utilisateursFiltres.slice(
    (pageCourante - 1) * PAGE_SIZE,
    pageCourante * PAGE_SIZE
  );

  const debutAffichage =
    utilisateursFiltres.length === 0
      ? 0
      : (pageCourante - 1) * PAGE_SIZE + 1;

  const finAffichage = Math.min(
    pageCourante * PAGE_SIZE,
    utilisateursFiltres.length
  );

  // =========================================================
  // GROUPEMENT PAR MAGASIN
  // =========================================================

  const groupes = useMemo(() => {
    const map = new Map();

    utilisateursPagines.forEach((user) => {
      const key = user.magasin?.id ?? 'sans-magasin';

      if (!map.has(key)) {
        map.set(key, {
          id: user.magasin?.id ?? null,
          magasin: user.magasin ?? null,
          nom: user.magasin?.nom ?? 'Personnel sans magasin',
          utilisateurs: [],
        });
      }

      map.get(key).utilisateurs.push(user);
    });

    return Array.from(map.values());
  }, [utilisateursPagines]);

  // =========================================================
  // RAFRAÎCHISSEMENT ET RESET
  // =========================================================

  function actualiser() {
    setRefreshKey((value) => value + 1);
  }

  function reinitialiserFiltres() {
    setSearch('');
    setRoleFilter('');
    setMagasinFilter('');
    setPage(1);
  }

  const filtresActifs =
    Boolean(search || roleFilter || magasinFilter);

  // =========================================================
  // ACTIONS
  // =========================================================

  function actionsUtilisateur(user) {
    if (!peutVoirHistoriqueUtilisateur(user)) return [];

    return [
      {
        key: 'historique',
        label: 'Voir l’historique',
        icon: History,
        onClick: () => setUtilisateurHistorique(user),
      },
    ];
  }

  function actionsMagasin(magasin) {
    if (!magasin || !peutVoirHistoriqueMagasin(magasin)) {
      return [];
    }

    return [
      {
        key: 'historique',
        label: 'Historique du magasin',
        icon: History,
        onClick: () => setMagasinHistorique(magasin),
      },
    ];
  }

  // =========================================================
  // AFFICHAGE
  // =========================================================

  return (
    <div className="w-full max-w-full space-y-5 overflow-x-hidden pb-6">

      {/* EN-TÊTE */}

      <div className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Users className="h-6 w-6" />
            </div>

            <div className="min-w-0">
              <h1 className="text-xl font-bold sm:text-2xl">
                Annuaire du personnel
              </h1>

              <p className="mt-1 text-sm text-muted-foreground">
                Retrouvez les collaborateurs et leurs affectations actuelles.
              </p>
            </div>
          </div>

          <div className="flex w-full gap-2 lg:w-auto">
            {currentUser?.id && (
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setUtilisateurHistorique(currentUser)
                }
                className="flex-1 gap-2 lg:flex-none"
              >
                <History className="h-4 w-4" />
                Mon historique
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              onClick={actualiser}
              disabled={loading}
              className="gap-2"
              aria-label="Actualiser l'annuaire"
            >
              <RefreshCw
                className={`h-4 w-4 ${
                  loading ? 'animate-spin' : ''
                }`}
              />
              <span className="hidden sm:inline">Actualiser</span>
            </Button>
          </div>
        </div>
      </div>

      {/* STATISTIQUES */}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatistiqueCard
          titre="Collaborateurs"
          valeur={statistiques.total}
          description="Personnel référencé"
          icon={Users}
        />

        <StatistiqueCard
          titre="Magasins"
          valeur={statistiques.magasins}
          description="Avec du personnel"
          icon={Store}
        />

        <StatistiqueCard
          titre="Fonctions"
          valeur={statistiques.roles}
          description="Rôles représentés"
          icon={BriefcaseBusiness}
        />

        <StatistiqueCard
          titre="Sans magasin"
          valeur={statistiques.sansMagasin}
          description="Fonctions transversales"
          icon={Building2}
        />
      </div>

      {/* ERREUR */}

      {error && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3 text-sm text-destructive">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <p>{error}</p>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={actualiser}
              className="shrink-0"
            >
              Réessayer
            </Button>
          </CardContent>
        </Card>
      )}

      {/* FILTRES */}

      <Card className="rounded-2xl shadow-sm">
        <CardHeader className="border-b px-4 py-4 sm:px-6">
          <CardTitle className="flex items-center gap-2 text-base">
            <Filter className="h-5 w-5 text-primary" />
            Rechercher et filtrer
          </CardTitle>
        </CardHeader>

        <CardContent className="p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">

            <div className="relative xl:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Rechercher un collaborateur, un magasin, un rôle..."
                className="h-11 rounded-xl pl-9 pr-9"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:bg-muted"
                  aria-label="Effacer la recherche"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <select
              value={magasinFilter}
              onChange={(event) => setMagasinFilter(event.target.value)}
              className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
              aria-label="Filtrer par magasin"
            >
              <option value="">Tous les magasins</option>

              {magasins.map((magasin) => (
                <option key={magasin.id} value={magasin.id}>
                  {magasin.nom}
                </option>
              ))}
            </select>

            <select
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value)}
              className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
              aria-label="Filtrer par fonction"
            >
              <option value="">Toutes les fonctions</option>

              {Object.entries(ROLE_LABELS).map(([role, label]) => (
                <option key={role} value={role}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 flex flex-col gap-2 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              {utilisateursFiltres.length} collaborateur(s) trouvé(s)
            </p>

            {filtresActifs && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={reinitialiserFiltres}
                className="self-start sm:self-auto"
              >
                Réinitialiser les filtres
                <X className="ml-1 h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* CHARGEMENT */}

      {loading && (
        <Card className="rounded-2xl">
          <CardContent className="flex min-h-[260px] flex-col items-center justify-center gap-3 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm">Chargement de l'annuaire...</p>
          </CardContent>
        </Card>
      )}

      {/* LISTE */}

      {!loading && !error && (
        <>
          {groupes.length === 0 ? (
            <Card className="rounded-2xl">
              <CardContent className="flex min-h-[260px] flex-col items-center justify-center px-5 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
                  <UserRound className="h-7 w-7 text-muted-foreground" />
                </div>

                <h3 className="font-semibold">
                  Aucun collaborateur trouvé
                </h3>

                <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                  Modifiez votre recherche ou vos filtres pour afficher le personnel.
                </p>

                {filtresActifs && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={reinitialiserFiltres}
                    className="mt-4"
                  >
                    Réinitialiser les filtres
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {groupes.map((groupe) => {
                const actionsMagasinDisponibles =
                  actionsMagasin(groupe.magasin);

                return (
                  <Card
                    key={groupe.id ?? 'sans-magasin'}
                    className="overflow-hidden rounded-2xl shadow-sm"
                  >
                    <CardHeader className="border-b bg-muted/20 px-4 py-4 sm:px-5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                            {groupe.magasin ? (
                              <Store className="h-5 w-5" />
                            ) : (
                              <Building2 className="h-5 w-5" />
                            )}
                          </div>

                          <div className="min-w-0">
                            <CardTitle className="truncate text-base">
                              {groupe.nom}
                            </CardTitle>

                            <p className="mt-1 text-xs text-muted-foreground">
                              {groupe.utilisateurs.length} collaborateur(s)
                            </p>
                          </div>
                        </div>

                        {actionsMagasinDisponibles.length > 0 && (
                          <ActionMenu
                            items={actionsMagasinDisponibles}
                          />
                        )}
                      </div>
                    </CardHeader>

                    <CardContent className="p-0">

                      {/* VERSION ORDINATEUR */}

                      <div className="hidden overflow-x-auto md:block">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Collaborateur</TableHead>
                              <TableHead>Fonction(s)</TableHead>
                              <TableHead className="text-right">
                                Actions
                              </TableHead>
                            </TableRow>
                          </TableHeader>

                          <TableBody>
                            {groupe.utilisateurs.map((user) => {
                              const actions = actionsUtilisateur(user);

                              return (
                                <TableRow key={user.id}>
                                  <TableCell>
                                    <div className="flex min-w-[200px] items-center gap-3">
                                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                                        {getInitiales(user)}
                                      </div>

                                      <div className="min-w-0">
                                        <p className="font-semibold">
                                          {user.prenom} {user.nom}
                                        </p>
                                      </div>
                                    </div>
                                  </TableCell>

                                  <TableCell>
                                    <div className="flex max-w-[360px] flex-wrap gap-1.5">
                                      {(user.roles ?? []).map((role) => (
                                        <Badge
                                          key={role}
                                          variant="outline"
                                          className={getRoleClass(role)}
                                        >
                                          {getRoleLabel(role)}
                                        </Badge>
                                      ))}
                                    </div>
                                  </TableCell>

                                  <TableCell className="text-right">
                                    {actions.length > 0 ? (
                                      <ActionMenu items={actions} />
                                    ) : (
                                      <span className="text-xs text-muted-foreground">
                                        —
                                      </span>
                                    )}
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </div>

                      {/* VERSION MOBILE */}

                      <div className="space-y-3 p-3 md:hidden">
                        {groupe.utilisateurs.map((user) => {
                          const actions = actionsUtilisateur(user);

                          return (
                            <div
                              key={user.id}
                              className="rounded-xl border bg-card p-3"
                            >
                              <div className="flex items-start gap-3">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-bold text-primary">
                                  {getInitiales(user)}
                                </div>

                                <div className="min-w-0 flex-1">
                                  <p className="break-words font-semibold">
                                    {user.prenom} {user.nom}
                                  </p>

                                  <div className="mt-2 flex flex-wrap gap-1.5">
                                    {(user.roles ?? []).map((role) => (
                                      <Badge
                                        key={role}
                                        variant="outline"
                                        className={`text-[10px] ${getRoleClass(role)}`}
                                      >
                                        {getRoleLabel(role)}
                                      </Badge>
                                    ))}
                                  </div>
                                </div>

                                {actions.length > 0 && (
                                  <div className="shrink-0">
                                    <ActionMenu items={actions} />
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* PAGINATION */}

          {utilisateursFiltres.length > 0 && (
            <div className="flex flex-col items-center justify-between gap-3 border-t pt-4 sm:flex-row">
              <p className="text-xs text-muted-foreground">
                Affichage de {debutAffichage} à {finAffichage} sur{' '}
                {utilisateursFiltres.length} collaborateur(s)
              </p>

              <Pagination
                page={pageCourante}
                totalPages={totalPages}
                onChange={setPage}
              />
            </div>
          )}
        </>
      )}

      {/* MODALE HISTORIQUE EMPLOYÉ */}

      <UserHistoryModal
        open={Boolean(utilisateurHistorique)}
        onOpenChange={(open) => {
          if (!open) setUtilisateurHistorique(null);
        }}
        user={utilisateurHistorique}
        token={token}
      />

      {/* MODALE HISTORIQUE MAGASIN */}

      <MagasinHistoryModal
        open={Boolean(magasinHistorique)}
        onOpenChange={(open) => {
          if (!open) setMagasinHistorique(null);
        }}
        magasin={magasinHistorique}
        token={token}
      />
    </div>
  );
}
