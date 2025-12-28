import { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle, 
  CardDescription 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Plus, 
  Shield, 
  Edit2, 
  Trash2, 
  Users,
  Info
} from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { authService } from "@/services/authService";
import { rolesService, Role, Permission } from "@/services/roles.service";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

// 🔹 Permissions possibles
const ALL_PERMISSIONS: Permission[] = ['read', 'write', 'delete'];

// 🔹 Modal pour créer un rôle
function CreateRoleModal({ onRoleCreated }: { onRoleCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(false);

  const togglePermission = (perm: Permission) => {
    setPermissions(prev =>
      prev.includes(perm) ? prev.filter(p => p !== perm) : [...prev, perm]
    );
  };

  const handleCreate = async () => {
    if (!name || !description) return alert('Veuillez remplir tous les champs');
    setLoading(true);
    try {
      await rolesService.createRole({ name, description, permissions });
      setOpen(false);
      setName('');
      setDescription('');
      setPermissions([]);
      onRoleCreated();
    } catch (err) {
      console.error(err);
      alert('Erreur lors de la création du rôle');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Plus className="w-4 h-4" />
          Créer un rôle
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Créer un nouveau rôle</DialogTitle>
          <DialogDescription>
            Remplissez les informations du rôle que vous souhaitez créer.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <label className="text-sm font-medium">Nom du rôle</label>
            <Input 
              placeholder="Ex: MANAGER" 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
            />
          </div>
          <div className="grid gap-2">
            <label className="text-sm font-medium">Description</label>
            <Input 
              placeholder="Description des responsabilités" 
              value={description} 
              onChange={(e) => setDescription(e.target.value)} 
            />
          </div>
          <div className="grid gap-2">
            <label className="text-sm font-medium">Permissions</label>
            <div className="flex gap-4">
              {ALL_PERMISSIONS.map(p => (
                <label key={p} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="rounded border-gray-300 text-primary focus:ring-primary"
                    checked={permissions.includes(p)}
                    onChange={() => togglePermission(p)}
                  />
                  <span className="text-sm capitalize">{p}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
          <Button onClick={handleCreate} disabled={loading}>
            {loading ? 'Création...' : 'Créer'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// 🔹 Composant principal Roles
export default function Roles() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRoles = async () => {
    setLoading(true);
    try {
      const data = await rolesService.getRoles();
      setRoles(data);
    } catch (err) {
      console.error('Erreur fetch roles:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoles();
  }, []);

  // Correction de la comparaison : on utilise name et on compare avec les valeurs Backend (Majuscules)
  const user = authService.getUser();
  const canDelete = user?.role.name === 'SUPER_ADMIN' || user?.role.name === 'ADMIN';

  if (loading) return (
    <div className="p-6 flex justify-center items-center h-full">
      <p className="text-muted-foreground animate-pulse">Chargement des rôles...</p>
    </div>
  );

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Gestion des Rôles"
        description="Définissez les niveaux d'accès et les permissions pour les utilisateurs."
        actions={<CreateRoleModal onRoleCreated={fetchRoles} />}
      />

      <div className="grid gap-6">
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              Rôles existants
            </CardTitle>
            <CardDescription>
              Il y a actuellement {roles.length} rôles configurés dans votre organisation.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[200px]">Rôle</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Permissions</TableHead>
                  <TableHead className="text-center">Utilisateurs</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roles.map(role => (
                  <TableRow key={role.id} className="group">
                    <TableCell className="font-medium flex items-center gap-2">
                      <Shield className="w-4 h-4 text-muted-foreground" />
                      {role.name}
                    </TableCell>
                    <TableCell className="max-w-[300px] text-muted-foreground text-xs italic">
                      {role.description || "Aucune description"}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {role.permissions?.slice(0, 3).map(perm => (
                          <Badge key={perm} variant="secondary" className="text-[10px] px-1.5 py-0 uppercase">
                            {perm}
                          </Badge>
                        ))}
                        {role.permissions && role.permissions.length > 3 && (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Badge variant="outline" className="text-[10px] px-1.5 py-0 cursor-help">
                                  +{role.permissions.length - 3}
                                </Badge>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="text-xs uppercase">{role.permissions.slice(3).join(', ')}</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1.5 text-muted-foreground">
                        <Users className="w-3.5 h-3.5" />
                        {role.userCount || 0}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        {/* On empêche la suppression du SUPER_ADMIN par sécurité */}
                        {canDelete && role.name !== 'SUPER_ADMIN' && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-blue-50/50 border-blue-100">
            <CardContent className="pt-6 flex gap-4">
              <Info className="w-5 h-5 text-blue-500 shrink-0" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-blue-900">Permissions dynamiques</p>
                <p className="text-xs text-blue-700">
                  Les modifications apportées aux rôles s'appliquent immédiatement à tous les utilisateurs concernés.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}