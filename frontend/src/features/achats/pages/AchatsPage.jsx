import { useSearchParams } from 'react-router-dom';

import { useAuth } from '@/auth/useAuth';
import { ROLES } from '@/auth/roles';

import AchatsCreationPage from './AchatsCreationPage';
import AchatsHistoriquePage from './AchatsHistoriquePage';

export default function AchatsPage() {
  const { user } = useAuth();

  const [
    searchParams,
    setSearchParams,
  ] = useSearchParams();

  const vue =
    searchParams.get('vue') ||
    'creation';

  const isAdmin =
    user?.roles?.includes(
      ROLES.ADMIN
    );

  const isGerant =
    user?.roles?.includes(
      ROLES.GERANT
    );

  const estGerantCentral =
    user?.magasin?.type ===
    'entrepot_central';

  /*
   * ADMIN
   * peut accéder à la création ET à l'historique.
   */
  if (isAdmin) {
    return vue === 'historique' ? (
      <AchatsHistoriquePage
        onRetour={() => {
          setSearchParams({});
        }}
      />
    ) : (
      <AchatsCreationPage
        onVoirHistorique={() => {
          setSearchParams({
            vue: 'historique',
          });
        }}
      />
    );
  }

  /*
   * GERANT CENTRAL
   * accès à l'historique uniquement.
   */
  if (
    isGerant &&
    estGerantCentral
  ) {
    return (
      <AchatsHistoriquePage />
    );
  }

  return null;
}