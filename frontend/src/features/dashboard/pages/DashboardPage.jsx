import { useAuth } from '@/auth/useAuth';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import StatCard from '@/components/shared/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Banknote, Package, Truck, AlertTriangle, LogOut } from 'lucide-react';
import { colors } from '@/theme/colors';

// Données fictives pour la démo visuelle
const ventesSemaine = [
  { jour: 'Lun', detail: 1200, gros: 2400 },
  { jour: 'Mar', detail: 1900, gros: 2100 },
  { jour: 'Mer', detail: 1500, gros: 3000 },
  { jour: 'Jeu', detail: 2200, gros: 2800 },
  { jour: 'Ven', detail: 3000, gros: 4500 },
  { jour: 'Sam', detail: 3500, gros: 2000 },
  { jour: 'Dim', detail: 800, gros: 500 },
];

const ventesCategorie = [
  { name: 'Poisson', value: 4500 },
  { name: 'Poulet', value: 3200 },
  { name: 'Saucisses', value: 1800 },
  { name: 'Autres', value: 1200 },
];

const dernieresVentes = [
  { id: 'V-20240520-001', magasin: 'Magasin Central', montant: '450 €', statut: 'Livrée', type: 'Détail' },
  { id: 'V-20240520-002', magasin: 'Point de Vente A', montant: '1200 €', statut: 'En attente', type: 'Gros' },
  { id: 'V-20240520-003', magasin: 'Magasin Central', montant: '85 €', statut: 'Livrée', type: 'Détail' },
  { id: 'V-20240520-004', magasin: 'Point de Vente B', montant: '2100 €', statut: 'Annulée', type: 'Gros' },
];

export default function DashboardPage() {
  const { user, logout } = useAuth();

  return (
    <div className="space-y-6">
      
      {/* Titre de la page avec ton user et ton bouton déconnexion */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Vue d'ensemble du réseau</h2>
          <p className="text-muted-foreground">
            Connecté en tant que <strong className="text-foreground">{user?.nom}</strong> ({user?.roles?.join(', ')})
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={logout} className="gap-2 w-fit">
          <LogOut className="w-4 h-4" />
          Se déconnecter
        </Button>
      </div>

      {/* 1. Cartes de Statistiques */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Chiffre d'affaires (Jour)" value="8 450 €" icon={Banknote} variant="default" />
        <StatCard title="Articles en stock" value="12 500 kg" icon={Package} variant="success" />
        <StatCard title="Livraisons en cours" value="4 tournées" icon={Truck} variant="default" />
        <StatCard title="Alertes Stock Bas" value="2 produits" icon={AlertTriangle} variant="warning" />
      </div>

      {/* 2. Graphiques */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        
        <Card className="col-span-1 lg:col-span-4">
          <CardHeader>
            <CardTitle>Ventes de la semaine (Gros vs Détail)</CardTitle>
          </CardHeader>
          <CardContent className="pl-2">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={ventesSemaine}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis dataKey="jour" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}€`} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    border: '1px solid hsl(var(--border))', 
                    borderRadius: 'var(--radius)',
                    color: 'hsl(var(--card-foreground))'
                  }} 
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="detail" fill={colors.primary.DEFAULT} radius={[4, 4, 0, 0]} name="Détail" />
                <Bar dataKey="gros" fill={colors.chart[3]} radius={[4, 4, 0, 0]} name="Gros" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="col-span-1 lg:col-span-3">
          <CardHeader>
            <CardTitle>Répartition des ventes par catégorie</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie 
                  data={ventesCategorie} 
                  cx="50%" 
                  cy="50%" 
                  innerRadius={60} 
                  outerRadius={90} 
                  paddingAngle={5} 
                  dataKey="value"
                >
                  {ventesCategorie.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={Object.values(colors.chart)[index % 4]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    border: '1px solid hsl(var(--border))', 
                    borderRadius: 'var(--radius)',
                    color: 'hsl(var(--card-foreground))'
                  }} 
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* 3. Tableau des dernières ventes */}
      <Card>
        <CardHeader>
          <CardTitle>Dernières ventes effectuées</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Numéro de Vente</TableHead>
                  <TableHead className="hidden md:table-cell">Magasin</TableHead>
                  <TableHead className="hidden md:table-cell">Type</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="text-right">Montant</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dernieresVentes.map((vente) => (
                  <TableRow key={vente.id}>
                    <TableCell className="font-medium tabular-nums">{vente.id}</TableCell>
                    <TableCell className="hidden md:table-cell text-muted-foreground">{vente.magasin}</TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Badge variant={vente.type === 'Gros' ? 'secondary' : 'outline'}>
                        {vente.type}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant={vente.statut === 'Livrée' ? 'success' : vente.statut === 'Annulée' ? 'destructive' : 'warning'}
                        className="bg-success/10 text-success border-success/20 hover:bg-success/20"
                      >
                        {vente.statut}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{vente.montant}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

    </div>
  );
}