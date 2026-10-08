import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/auth/useAuth';
import { ventesApi } from '@/api/ventes';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Loader2,
  AlertCircle,
  Package,
  ChevronDown,
  Pencil,
  XCircle,
} from 'lucide-react';
import { ActionMenu } from '@/components/shared/ActionMenu';

const getStatutBadgeClass = (statut) => {
  if (statut === 'payee')
    return 'bg-success/10 text-success border-success/20';

  if (statut === 'commandee')
    return 'bg-warning/10 text-warning border-warning/20';

  return 'bg-destructive/10 text-destructive border-destructive/20';
};

export function VentesEnAttenteList({
  onSelect,
  onAnnuler,
  onModifier,
  statuts = 'payee',
}) {
  const { token } = useAuth();

  const [ventes, setVentes] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [annulingId, setAnnulingId] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);

  const charger = useCallback(
    async (page = 1) => {
      if (page === 1) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      setError(null);

      try {
        const response = await ventesApi.list(token, {
          statut: statuts,
          page,
        });

        if (page === 1) {
          setVentes(response.items);
        } else {
          setVentes((prev) => [...prev, ...response.items]);
        }

        setMeta(response.meta);
      } catch (err) {
        setError(err.message || 'Erreur lors du chargement des ventes.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [token, statuts]
  );

  useEffect(() => {
    charger(1);
  }, [charger]);

  async function handleAnnuler(id) {
    if (!window.confirm('Voulez-vous vraiment annuler cette vente ?')) {
      return;
    }

    setAnnulingId(id);

    try {
      await ventesApi.annuler(id, token);

      setVentes((prev) => prev.filter((v) => v.id !== id));

      onAnnuler?.(id);
    } catch (err) {
      setError(err.message || "Erreur lors de l'annulation.");
    } finally {
      setAnnulingId(null);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center p-8">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="w-full max-w-full overflow-x-hidden space-y-3 pb-20">

      {error && (
        <Card className="border-destructive/50 bg-destructive/10">
          <CardContent className="flex items-center gap-2 p-3 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            <span>{error}</span>
          </CardContent>
        </Card>
      )}

      {ventes.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
          <Package className="mb-3 h-10 w-10 opacity-20" />
          <p className="font-medium">Aucune vente trouvée.</p>
        </div>
      ) : (
        <>
          {ventes.map((v) => {
            const menuItems = [];

            if (onModifier) {
              menuItems.push({
                label: 'Modifier',
                icon: Pencil,
                onClick: () => onModifier(v),
              });
            }

            if (onAnnuler) {
              menuItems.push({
                label: 'Annuler la vente',
                icon: XCircle,
                destructive: true,
                onClick: () => handleAnnuler(v.id),
              });
            }

            return (
              <Card
                key={v.id}
                onClick={() => onSelect?.(v)}
                className={`relative w-full max-w-full overflow-hidden ${
                  openMenuId === v.id ? 'z-20' : 'z-0'
                } ${
                  onSelect
                    ? 'cursor-pointer transition-colors hover:border-primary'
                    : ''
                }`}
              >
                <CardContent className="space-y-3 p-4">

                  {/* Ligne 1 */}
                  <div className="flex items-start justify-between gap-2">

                    <div className="min-w-0 flex-1">

                      <div className="flex flex-wrap items-center gap-2">

                        <span className="truncate font-mono text-sm font-semibold md:text-base">
                          {v.numero}
                        </span>

                        <Badge
                          variant="outline"
                          className={`uppercase flex-none ${getStatutBadgeClass(
                            v.statut
                          )}`}
                        >
                          {v.statut === 'payee'
                            ? 'Payée'
                            : v.statut === 'commandee'
                            ? 'Commandée'
                            : 'Annulée'}
                        </Badge>

                      </div>

                    </div>

                    {(onModifier || onAnnuler) && (
                      <div className="flex-none">

                        {annulingId === v.id ? (
                          <Loader2 className="h-5 w-5 animate-spin text-destructive" />
                        ) : (
                          <ActionMenu
                            items={menuItems}
                            onOpenChange={(open) =>
                              setOpenMenuId(open ? v.id : null)
                            }
                          />
                        )}

                      </div>
                    )}

                  </div>

                  {/* Ligne 2 */}

                  <div className="break-words text-sm text-muted-foreground">

                    {new Date(v.date).toLocaleString('fr-FR')}

                    {(v.clientNom || v.clientPrenom) && (
                      <>
                        {' — '}
                        {`${v.clientPrenom ?? ''} ${v.clientNom ?? ''}`}
                      </>
                    )}

                  {v.type && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                      {v.type}
                    </span>
                  )}

                  </div>

                  {/* Ligne 3 */}

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">

                    <p className="min-w-0 flex-1 break-words text-xs text-muted-foreground">

                      {v.lignes
                        .map((l) => `${l.quantite} ×  ${l.produit.categorie}`)
                        .join(', ')}

                    </p>

                    <div className="flex-none self-end sm:self-auto">

                      <span className="text-lg font-bold tabular-nums">
                        {parseFloat(v.montantTotal).toLocaleString('fr-FR')}

                        <span className="ml-1 text-xs font-normal text-muted-foreground">
                          F
                        </span>
                      </span>

                    </div>

                  </div>

                </CardContent>
              </Card>
            );
          })}

          {meta.page < meta.pages && (
            <div className="flex justify-center pt-4">

              <Button
                variant="outline"
                onClick={() => charger(meta.page + 1)}
                disabled={loadingMore}
              >
                {loadingMore ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <ChevronDown className="mr-2 h-4 w-4" />
                )}

                Charger plus ({ventes.length}/{meta.total})

              </Button>

            </div>
          )}
        </>
      )}
    </div>
  );
}