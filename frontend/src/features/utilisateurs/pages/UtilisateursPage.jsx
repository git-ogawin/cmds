import { useMemo, useState } from 'react';

import { useUtilisateurs } from '../hooks/useUtilisateurs';
import { utilisateursApi } from '@/api/utilisateurs';
import { useAuth } from '@/auth/useAuth';

import { UserFormModal } from '../components/UserFormModal';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

import {
  AlertCircle,
  CheckCircle,
  Filter,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
  UserX,
  X,
} from 'lucide-react';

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

export default function UtilisateursPage() {
  const { token } = useAuth();

  const {
    utilisateurs,
    loading,
    error,
    refetch,
  } = useUtilisateurs();

  const [modalOpen, setModalOpen] =
    useState(false);

  const [togglingId, setTogglingId] =
    useState(null);

  const [search, setSearch] =
    useState('');

  const [roleFilter, setRoleFilter] =
    useState('');

  const [statusFilter, setStatusFilter] =
    useState('');

  const [magasinFilter, setMagasinFilter] =
    useState('');

  const [actionError, setActionError] =
    useState(null);

  const [confirmUser, setConfirmUser] =
    useState(null);

  /*
   * =========================================================
   * MAGASINS DISPONIBLES POUR LE FILTRE
   * =========================================================
   */

  const magasins = useMemo(() => {
    const map = new Map();

    (Array.isArray(utilisateurs)
      ? utilisateurs
      : []
    ).forEach((user) => {
      if (
        user?.magasin?.id &&
        user?.magasin?.nom
      ) {
        map.set(
          user.magasin.id,
          user.magasin.nom
        );
      }
    });

    return Array.from(map.entries())
      .map(([id, nom]) => ({
        id,
        nom,
      }))
      .sort((a, b) =>
        a.nom.localeCompare(
          b.nom,
          'fr-FR'
        )
      );
  }, [utilisateurs]);

  /*
   * =========================================================
   * UTILISATEURS FILTRÉS
   * =========================================================
   */

  const utilisateursFiltres = useMemo(() => {
    const terme = search
      .trim()
      .toLowerCase();

    return (
      Array.isArray(utilisateurs)
        ? utilisateurs
        : []
    ).filter((user) => {
      /*
       * Recherche
       */
      const texteRecherche = [
        user.prenom,
        user.nom,
        user.email,
        user.magasin?.nom,
        ...(Array.isArray(user.roles)
          ? user.roles.map(getRoleLabel)
          : []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      if (
        terme &&
        !texteRecherche.includes(terme)
      ) {
        return false;
      }

      /*
       * Filtre rôle
       */
      if (
        roleFilter &&
        !user.roles?.includes(roleFilter)
      ) {
        return false;
      }

      /*
       * Filtre statut
       */
      if (statusFilter === 'actif' && !user.actif) {
        return false;
      }

      if (
        statusFilter === 'inactif' &&
        user.actif
      ) {
        return false;
      }

      /*
       * Filtre magasin
       */
      if (
        magasinFilter &&
        user.magasin?.id !== magasinFilter
      ) {
        return false;
      }

      return true;
    });
  }, [
    utilisateurs,
    search,
    roleFilter,
    statusFilter,
    magasinFilter,
  ]);

  /*
   * =========================================================
   * STATISTIQUES
   * =========================================================
   */

  const statistiques = useMemo(() => {
    const liste = Array.isArray(
      utilisateurs
    )
      ? utilisateurs
      : [];

    return {
      total: liste.length,

      actifs: liste.filter(
        (u) => u.actif
      ).length,

      inactifs: liste.filter(
        (u) => !u.actif
      ).length,

      admins: liste.filter(
        (u) =>
          u.roles?.includes(
            'ROLE_ADMIN'
          )
      ).length,
    };
  }, [utilisateurs]);

  /*
   * =========================================================
   * RESET FILTRES
   * =========================================================
   */

  const reinitialiserFiltres = () => {
    setSearch('');
    setRoleFilter('');
    setStatusFilter('');
    setMagasinFilter('');
    setActionError(null);
  };

  /*
   * =========================================================
   * TOGGLE ACTIF
   * =========================================================
   */

  async function handleToggleActif(user) {
    setActionError(null);

    /*
     * Demande de confirmation uniquement
     * pour désactiver.
     */
    if (user.actif) {
      setConfirmUser(user);
      return;
    }

    await executerToggle(user);
  }

  async function executerToggle(user) {
    setTogglingId(user.id);
    setConfirmUser(null);
    setActionError(null);

    try {
      await utilisateursApi.toggleActif(
        user.id,
        !user.actif,
        token
      );

      await refetch();
    } catch (err) {
      setActionError(
        err?.message ||
          'Erreur lors de la mise à jour.'
      );
    } finally {
      setTogglingId(null);
    }
  }

  /*
   * =========================================================
   * RAFRAÎCHISSEMENT
   * =========================================================
   */

  const actualiser = async () => {
    setActionError(null);

    try {
      await refetch();
    } catch (err) {
      setActionError(
        err?.message ||
          'Impossible d’actualiser la liste.'
      );
    }
  };

  return (
    <div className="w-full max-w-full space-y-5 overflow-x-hidden pb-6">

      {/* =====================================================
          HEADER
      ===================================================== */}

      <div className="rounded-2xl border bg-card p-4 shadow-sm sm:p-5">

        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

          <div className="flex min-w-0 items-center gap-3">

            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Users className="h-5 w-5" />
            </div>

            <div className="min-w-0">

              <h1 className="truncate text-xl font-bold sm:text-2xl">
                Utilisateurs
              </h1>

              <p className="mt-1 text-sm text-muted-foreground">
                Gérez les comptes, rôles et accès du personnel.
              </p>

            </div>

          </div>

          <div className="flex w-full gap-2 sm:w-auto">

            <Button
              type="button"
              variant="outline"
              onClick={actualiser}
              disabled={loading}
              className="flex-1 gap-2 sm:flex-none"
            >
              <RefreshCw
                className={`h-4 w-4 ${
                  loading
                    ? 'animate-spin'
                    : ''
                }`}
              />

              <span className="hidden sm:inline">
                Actualiser
              </span>
            </Button>

            <Button
              type="button"
              onClick={() =>
                setModalOpen(true)
              }
              className="flex-1 gap-2 sm:flex-none"
            >
              <UserPlus className="h-4 w-4" />
              Nouvel utilisateur
            </Button>

          </div>

        </div>

      </div>

      {/* =====================================================
          STATISTIQUES
      ===================================================== */}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs text-muted-foreground">
                  Total
                </p>

                <p className="mt-1 text-2xl font-bold">
                  {statistiques.total}
                </p>
              </div>

              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Users className="h-4 w-4" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs text-muted-foreground">
                  Actifs
                </p>

                <p className="mt-1 text-2xl font-bold text-success">
                  {statistiques.actifs}
                </p>
              </div>

              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-success/10 text-success">
                <CheckCircle className="h-4 w-4" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs text-muted-foreground">
                  Inactifs
                </p>

                <p className="mt-1 text-2xl font-bold text-muted-foreground">
                  {statistiques.inactifs}
                </p>
              </div>

              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-muted">
                <UserX className="h-4 w-4" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs text-muted-foreground">
                  Administrateurs
                </p>

                <p className="mt-1 text-2xl font-bold">
                  {statistiques.admins}
                </p>
              </div>

              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                <ShieldCheck className="h-4 w-4" />
              </div>
            </div>
          </CardContent>
        </Card>

      </div>

      {/* =====================================================
          ERREURS
      ===================================================== */}

      {(error || actionError) && (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="flex items-start gap-3 p-4 text-sm text-destructive">

            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />

            <span>
              {actionError || error}
            </span>

          </CardContent>
        </Card>
      )}

      {/* =====================================================
          FILTRES
      ===================================================== */}

      <Card className="rounded-2xl shadow-sm">

        <CardHeader className="border-b px-4 py-4 sm:px-6">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <Filter className="h-5 w-5 text-primary" />
            Rechercher et filtrer
          </CardTitle>
        </CardHeader>

        <CardContent className="p-4 sm:p-6">

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">

            {/* RECHERCHE */}

            <div className="space-y-2 lg:col-span-2">

              <label className="text-xs font-medium text-muted-foreground">
                Recherche
              </label>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                <Input
                  value={search}
                  onChange={(event) =>
                    setSearch(
                      event.target.value
                    )
                  }
                  placeholder="Nom, prénom, email, rôle..."
                  className="h-10 rounded-xl pl-9 pr-9"
                />

                {search && (
                  <button
                    type="button"
                    onClick={() =>
                      setSearch('')
                    }
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                    aria-label="Effacer la recherche"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

            </div>

            {/* ROLE */}

            <div className="space-y-2">

              <label className="text-xs font-medium text-muted-foreground">
                Rôle
              </label>

              <select
                value={roleFilter}
                onChange={(event) =>
                  setRoleFilter(
                    event.target.value
                  )
                }
                className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
              >
                <option value="">
                  Tous les rôles
                </option>

                {Object.entries(
                  ROLE_LABELS
                ).map(
                  ([role, label]) => (
                    <option
                      key={role}
                      value={role}
                    >
                      {label}
                    </option>
                  )
                )}
              </select>

            </div>

            {/* STATUT */}

            <div className="space-y-2">

              <label className="text-xs font-medium text-muted-foreground">
                Statut
              </label>

              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(
                    event.target.value
                  )
                }
                className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
              >
                <option value="">
                  Tous
                </option>

                <option value="actif">
                  Actifs
                </option>

                <option value="inactif">
                  Inactifs
                </option>
              </select>

            </div>

            {/* MAGASIN */}

            <div className="space-y-2">

              <label className="text-xs font-medium text-muted-foreground">
                Magasin
              </label>

              <select
                value={magasinFilter}
                onChange={(event) =>
                  setMagasinFilter(
                    event.target.value
                  )
                }
                className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
              >
                <option value="">
                  Tous les magasins
                </option>

                {magasins.map(
                  (magasin) => (
                    <option
                      key={magasin.id}
                      value={magasin.id}
                    >
                      {magasin.nom}
                    </option>
                  )
                )}
              </select>

            </div>

            {/* RESET */}

            <div className="flex items-end">

              <Button
                type="button"
                variant="outline"
                onClick={
                  reinitialiserFiltres
                }
                className="h-10 w-full"
                disabled={
                  !search &&
                  !roleFilter &&
                  !statusFilter &&
                  !magasinFilter
                }
              >
                Réinitialiser
              </Button>

            </div>

          </div>

          <div className="mt-4 flex flex-col gap-2 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">

            <p className="text-xs text-muted-foreground">
              {utilisateursFiltres.length}{' '}
              utilisateur
              {utilisateursFiltres.length > 1
                ? 's'
                : ''}{' '}
              affiché
              {utilisateursFiltres.length > 1
                ? 's'
                : ''}
            </p>

            {(
              search ||
              roleFilter ||
              statusFilter ||
              magasinFilter
            ) && (
              <p className="text-xs text-primary">
                Filtres actifs
              </p>
            )}

          </div>

        </CardContent>
      </Card>

      {/* =====================================================
          CHARGEMENT
      ===================================================== */}

      {loading ? (
        <Card>
          <CardContent className="flex min-h-[260px] items-center justify-center">
            <div className="flex flex-col items-center gap-3 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="text-sm">
                Chargement des utilisateurs...
              </span>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* ===================================================
              DESKTOP / TABLETTE
          =================================================== */}

          <Card className="hidden overflow-hidden rounded-2xl md:block">

            <CardHeader className="border-b px-4 py-4 sm:px-6">
              <CardTitle className="text-base">
                Liste du personnel
              </CardTitle>
            </CardHeader>

            <div className="overflow-x-auto">

              <Table>
                <TableHeader>
                  <TableRow>

                    <TableHead>
                      Utilisateur
                    </TableHead>

                    <TableHead>
                      Rôle
                    </TableHead>

                    <TableHead>
                      Magasin
                    </TableHead>

                    <TableHead>
                      Statut
                    </TableHead>

                    <TableHead className="text-right">
                      Action
                    </TableHead>

                  </TableRow>
                </TableHeader>

                <TableBody>

                  {utilisateursFiltres.length ===
                  0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="h-32 text-center text-muted-foreground"
                      >
                        Aucun utilisateur ne correspond aux filtres.
                      </TableCell>
                    </TableRow>
                  ) : (
                    utilisateursFiltres.map(
                      (user) => (
                        <TableRow
                          key={user.id}
                        >

                          {/* UTILISATEUR */}

                          <TableCell>
                            <div className="min-w-0">

                              <div className="font-semibold">
                                {user.prenom}{' '}
                                {user.nom}
                              </div>

                              <div className="mt-0.5 text-xs text-muted-foreground">
                                {user.email}
                              </div>

                            </div>
                          </TableCell>

                          {/* ROLE */}

                          <TableCell>
                            <div className="flex max-w-[240px] flex-wrap gap-1">

                              {(
                                Array.isArray(
                                  user.roles
                                )
                                  ? user.roles
                                  : []
                              ).map(
                                (role) => (
                                  <Badge
                                    key={role}
                                    variant="outline"
                                    className={`text-[10px] ${getRoleClass(role)}`}
                                  >
                                    {getRoleLabel(
                                      role
                                    )}
                                  </Badge>
                                )
                              )}

                            </div>
                          </TableCell>

                          {/* MAGASIN */}

                          <TableCell>
                            <span className="text-sm">
                              {user.magasin?.nom ??
                                '—'}
                            </span>
                          </TableCell>

                          {/* STATUT */}

                          <TableCell>
                            <Badge
                              variant="outline"
                              className={
                                user.actif
                                  ? 'border-success/30 bg-success/10 text-success'
                                  : 'border-border bg-muted text-muted-foreground'
                              }
                            >
                              {user.actif
                                ? 'Actif'
                                : 'Inactif'}
                            </Badge>
                          </TableCell>

                          {/* ACTION */}

                          <TableCell className="text-right">

                            <Button
                              type="button"
                              size="sm"
                              variant={
                                user.actif
                                  ? 'outline'
                                  : 'default'
                              }
                              disabled={
                                togglingId ===
                                user.id
                              }
                              onClick={() =>
                                handleToggleActif(
                                  user
                                )
                              }
                              className={
                                user.actif
                                  ? 'border-destructive/30 text-destructive hover:bg-destructive/10'
                                  : ''
                              }
                            >
                              {togglingId ===
                              user.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : user.actif ? (
                                'Désactiver'
                              ) : (
                                'Activer'
                              )}
                            </Button>

                          </TableCell>

                        </TableRow>
                      )
                    )
                  )}

                </TableBody>
              </Table>

            </div>
          </Card>

          {/* ===================================================
              MOBILE
          =================================================== */}

          <div className="space-y-3 md:hidden">

            {utilisateursFiltres.length === 0 ? (
              <Card className="rounded-2xl">
                <CardContent className="flex min-h-[220px] flex-col items-center justify-center text-center">

                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
                    <Users className="h-7 w-7 text-muted-foreground/50" />
                  </div>

                  <h3 className="font-semibold">
                    Aucun utilisateur trouvé
                  </h3>

                  <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                    Modifiez les filtres ou créez un nouvel utilisateur.
                  </p>

                </CardContent>
              </Card>
            ) : (
              utilisateursFiltres.map(
                (user) => (
                  <Card
                    key={user.id}
                    className="overflow-hidden rounded-2xl shadow-sm"
                  >
                    <CardContent className="space-y-4 p-4">

                      <div className="flex items-start justify-between gap-3">

                        <div className="min-w-0">

                          <h3 className="break-words font-bold">
                            {user.prenom}{' '}
                            {user.nom}
                          </h3>

                          <p className="mt-1 break-all text-sm text-muted-foreground">
                            {user.email}
                          </p>

                        </div>

                        <Badge
                          variant="outline"
                          className={`shrink-0 ${
                            user.actif
                              ? 'border-success/30 bg-success/10 text-success'
                              : 'border-border bg-muted text-muted-foreground'
                          }`}
                        >
                          {user.actif
                            ? 'Actif'
                            : 'Inactif'}
                        </Badge>

                      </div>

                      <div className="flex flex-wrap gap-2">

                        {(
                          Array.isArray(
                            user.roles
                          )
                            ? user.roles
                            : []
                        ).map(
                          (role) => (
                            <Badge
                              key={role}
                              variant="outline"
                              className={getRoleClass(
                                role
                              )}
                            >
                              {getRoleLabel(
                                role
                              )}
                            </Badge>
                          )
                        )}

                      </div>

                      <div className="rounded-xl bg-muted/40 p-3 text-sm">

                        <span className="text-xs text-muted-foreground">
                          Magasin
                        </span>

                        <div className="mt-1 font-medium">
                          {user.magasin?.nom ??
                            'Aucun magasin'}
                        </div>

                      </div>

                      <Button
                        type="button"
                        className="w-full"
                        variant={
                          user.actif
                            ? 'outline'
                            : 'default'
                        }
                        disabled={
                          togglingId ===
                          user.id
                        }
                        onClick={() =>
                          handleToggleActif(
                            user
                          )
                        }
                      >
                        {togglingId ===
                        user.id ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Mise à jour...
                          </>
                        ) : user.actif ? (
                          'Désactiver le compte'
                        ) : (
                          'Activer le compte'
                        )}
                      </Button>

                    </CardContent>
                  </Card>
                )
              )
            )}

          </div>
        </>
      )}

      {/* =====================================================
          CONFIRMATION DESACTIVATION
      ===================================================== */}

      {confirmUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">

          <Card className="w-full max-w-md rounded-2xl shadow-2xl">

            <CardHeader>

              <CardTitle className="flex items-center gap-2 text-lg">
                <UserX className="h-5 w-5 text-destructive" />
                Désactiver ce compte ?
              </CardTitle>

            </CardHeader>

            <CardContent className="space-y-3">

              <p className="text-sm text-muted-foreground">
                Vous êtes sur le point de désactiver le compte :
              </p>

              <div className="rounded-xl bg-muted p-3">
                <div className="font-semibold">
                  {confirmUser.prenom}{' '}
                  {confirmUser.nom}
                </div>

                <div className="mt-1 break-all text-sm text-muted-foreground">
                  {confirmUser.email}
                </div>
              </div>

              <div className="rounded-xl border border-warning/20 bg-warning/10 p-3 text-sm text-warning">
                Cet utilisateur ne pourra plus utiliser son compte tant qu'il restera désactivé.
              </div>

            </CardContent>

            <div className="flex flex-col-reverse gap-2 border-t p-4 sm:flex-row sm:justify-end">

              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setConfirmUser(null)
                }
                disabled={Boolean(togglingId)}
              >
                Annuler
              </Button>

              <Button
                type="button"
                variant="destructive"
                onClick={() =>
                  executerToggle(
                    confirmUser
                  )
                }
                disabled={Boolean(togglingId)}
              >
                {togglingId ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Désactivation...
                  </>
                ) : (
                  'Confirmer la désactivation'
                )}
              </Button>

            </div>

          </Card>
        </div>
      )}

      {/* =====================================================
          CREATION
      ===================================================== */}

      <UserFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        onCree={async () => {
          setModalOpen(false);
          await refetch();
        }}
      />

    </div>
  );
}