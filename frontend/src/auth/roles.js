// Miroir exact de role_hierarchy dans backend/config/packages/security.yaml.
// getRoles() côté backend renvoie les rôles bruts (ex: ['ROLE_ADMIN']),
// pas la hiérarchie étendue — donc on la réplique ici pour que le frontend
// se comporte pareil (un admin voit aussi les pages gérant/caissier/etc.).
export const ROLES = {
  ADMIN: 'ROLE_ADMIN',
  GERANT: 'ROLE_GERANT',
  CAISSIER: 'ROLE_CAISSIER',
  VENDEUR: 'ROLE_VENDEUR',
  CHAUFFEUR: 'ROLE_CHAUFFEUR',
  COMPTABLE: 'ROLE_COMPTABLE',
};

const ROLE_HIERARCHY = {
  [ROLES.ADMIN]: [ROLES.GERANT, ROLES.CAISSIER, ROLES.VENDEUR, ROLES.CHAUFFEUR, ROLES.COMPTABLE],
};

export function expandRoles(userRoles = []) {
  const expanded = new Set(userRoles);
  userRoles.forEach((r) => (ROLE_HIERARCHY[r] || []).forEach((sub) => expanded.add(sub)));
  return expanded;
}

export function hasAnyRole(userRoles = [], required = []) {
  if (required.length === 0) return true;
  const expanded = expandRoles(userRoles);
  return required.some((r) => expanded.has(r));
}

export function getHomeRoute(userRoles) {
  if (hasAnyRole(userRoles, [ROLES.ADMIN, ROLES.GERANT, ROLES.COMPTABLE])) return '/app/dashboard';
  if (hasAnyRole(userRoles, [ROLES.CAISSIER])) return '/app/encaissement';
  if (hasAnyRole(userRoles, [ROLES.VENDEUR])) return '/app/vendeur';
  if (hasAnyRole(userRoles, [ROLES.CHAUFFEUR])) return '/app/tournee';
  return '/'; // aucun rôle reconnu, jamais bloquant car "/" n'est pas protégé
}
export function estAutorise(rolesUtilisateur, rolesRequis, rolesExclus = []) {
  if (rolesExclus.length > 0 && hasAnyRole(rolesUtilisateur, rolesExclus)) {
    return false;
  }
  return hasAnyRole(rolesUtilisateur, rolesRequis);
}