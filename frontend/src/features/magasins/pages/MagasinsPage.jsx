import { useState } from 'react';
import { useMagasins } from '../hooks/useMagasins';
import { MagasinFormModal } from '../components/MagasinFormModal';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Plus, Pencil, Archive, Store, Loader2 } from 'lucide-react';
import { ActionMenu } from '@/components/shared/ActionMenu';
import  { TYPE_MAGASIN } from '@/constants/enums'; // <-- L'IMPORT  

export default function MagasinsPage() {
  const { magasins, loading, createMagasin, updateMagasin, archiveMagasin } = useMagasins();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMagasin, setEditingMagasin] = useState(null);

  const handleOpenCreate = () => {
    setEditingMagasin(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (magasin) => {
    setEditingMagasin(magasin);
    setIsModalOpen(true);
  };

  const handleSubmit = async (data) => {
    try {
      if (editingMagasin) {
        await updateMagasin(editingMagasin.id, data);
      } else {
        await createMagasin(data);
      }
      setIsModalOpen(false);
    } catch (error) {
      console.error("Erreur lors de l'enregistrement:", error);
      // Ici tu pourrais ajouter un toast d'erreur
    }
  };

  const handleArchive = async (id) => {
    if (window.confirm('Voulez-vous vraiment archiver ce magasin ? Il ne sera plus actif.')) {
      try {
        await archiveMagasin(id);
      } catch (error) {
        console.error("Erreur lors de l'archivage:", error);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Gestion des Magasins</h2>
          <p className="text-muted-foreground">Liste des entrepôts centraux et points de vente actifs.</p>
        </div>
        <Button onClick={handleOpenCreate} className="gap-2">
          <Plus className="w-4 h-4" />
          Ajouter un magasin
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Store className="w-5 h-5" /> Magasins Actifs</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center h-24">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="overflow-x-auto overflow-visible">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nom</TableHead>
                    <TableHead className="hidden md:table-cell">Adresse</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="hidden md:table-cell">Responsable</TableHead>
                    <TableHead className="hidden md:table-cell">Téléphone</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {magasins.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground py-6">
                        Aucun magasin actif trouvé.
                      </TableCell>
                    </TableRow>
                  ) : (
                    magasins.map((magasin) => (
                      <TableRow key={magasin.id}>
                        <TableCell className="font-medium">{magasin.nom}</TableCell>
                        <TableCell className="hidden md:table-cell text-muted-foreground">{magasin.adresse}</TableCell>
                        <TableCell>
                          <Badge variant={magasin.type === TYPE_MAGASIN.ENTREPOT_CENTRAL ? 'default' : 'secondary'}>
                            {magasin.type === TYPE_MAGASIN.ENTREPOT_CENTRAL ? 'Entrepôt Central' : 'Point de Vente'}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-muted-foreground">{magasin.responsable || '-'}</TableCell>
                      <TableCell className="hidden md:table-cell text-muted-foreground tabular-nums">
                        {magasin.telephone || '-'}
                        </TableCell>
                        <TableCell className="text-left">
                            <ActionMenu 
                                items={[
                                { label: 'Modifier', icon: Pencil, onClick: () => handleOpenEdit(magasin) },
                                { label: 'Archiver', icon: Archive, destructive: true, onClick: () => handleArchive(magasin.id) }
                                ]} 
                            />
                            </TableCell>
                      </TableRow>
                    ))
                  )}
                  <TableRow className="h-20 hover:bg-transparent border-0">
                      <TableCell colSpan={5} className="border-0 p-0"></TableCell>
                    </TableRow>
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* La modale s'affiche si isModalOpen est true */}
      <MagasinFormModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSubmit={handleSubmit}
        magasinToEdit={editingMagasin}
      />
    </div>
  );
}
