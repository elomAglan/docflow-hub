import { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { 
  Card, CardContent, CardHeader, CardTitle, CardDescription 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Plus, Shield, Edit2, Trash2, Users, Info, AlertTriangle 
} from 'lucide-react';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from '@/components/ui/input';

import { authService } from "@/services/authService";
import { rolesService, Role, Permission } from "@/services/roles.service";

// 🔹 Permissions possibles
const ALL_PERMISSIONS: Permission[] = ['upload', 'view', 'delete', 'download', 'archive'];
// ==========================================
// 🔹 COMPOSANT: Formulaire Création / Edition
// ==========================================
interface RoleFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: Role | null; // Si présent = Mode Édition
  onSuccess: () => void;
}

function RoleFormModal({ open, onOpenChange, initialData, onSuccess }: RoleFormModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(false);

  // Remplir le formulaire si on est en mode édition
  useEffect(() => {
    if (open) {
      if (initialData) {
        setName(initialData.name);
        setDescription(initialData.description || '');
        setPermissions(initialData.permissions || []);
      } else {
        // Reset pour mode création
        setName('');
        setDescription('');
        setPermissions([]);
      }
    }
  }, [open, initialData]);

  const togglePermission = (perm: Permission) => {
    setPermissions(prev =>
      prev.includes(perm) ? prev.filter(p => p !== perm) : [...prev, perm]
    );
  };

  const handleSubmit = async () => {
    if (!name) return; // Validation simple
    setLoading(true);
    try {
      if (initialData) {
        // 🔹 Mode EDIT
        await rolesService.updateRole(initialData.id, { name, description, permissions });
      } else {
        // 🔹 Mode CREATE
        await rolesService.createRole({ name, description, permissions });
      }
      onSuccess();
      onOpenChange(false);
    } catch (err) {
      console.error(err);
      alert("Une erreur est survenue lors de l'enregistrement.");
    } finally {
      setLoading(false);
    }
  };

  const isEditMode = !!initialData;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Modifier le rôle' : 'Créer un nouveau rôle'}</DialogTitle>
          <DialogDescription>
            {isEditMode 
              ? 'Modifiez les permissions et les détails de ce rôle.' 
              : 'Définissez les informations et les permissions du nouveau rôle.'}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <label className="text-sm font-medium">Nom du rôle</label>
            <Input 
              placeholder="Ex: MANAGER" 
              value={name} 
              onChange={(e) => setName(e.target.value)}
              // Souvent on empêche de changer le nom d'un rôle système
              disabled={loading} 
            />
          </div>
          <div className="grid gap-2">
            <label className="text-sm font-medium">Description</label>
            <Input 
              placeholder="Description des responsabilités" 
              value={description} 
              onChange={(e) => setDescription(e.target.value)}
              disabled={loading} 
            />
          </div>
          <div className="grid gap-2">
            <label className="text-sm font-medium">Permissions</label>
            <div className="flex flex-wrap gap-4 border p-4 rounded-md bg-slate-50/50">
              {ALL_PERMISSIONS.map(p => (
                <label key={p} className="flex items-center gap-2 cursor-pointer hover:text-primary transition-colors">
                  <input
                    type="checkbox"
                    className="rounded border-gray-300 text-primary focus:ring-primary h-4 w-4"
                    checked={permissions.includes(p)}
                    onChange={() => togglePermission(p)}
                    disabled={loading}
                  />
                  <span className="text-sm capitalize font-medium">{p}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Annuler
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? 'Enregistrement...' : (isEditMode ? 'Mettre à jour' : 'Créer')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ==========================================
// 🔹 COMPOSANT: Confirmation Suppression
// ==========================================
function DeleteRoleDialog({ 
  role, 
  open, 
  onOpenChange, 
  onConfirm 
}: { 
  role: Role | null, 
  open: boolean, 
  onOpenChange: (o: boolean) => void, 
  onConfirm: () => Promise<void> 
}) {
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    setLoading(true);
    await onConfirm();
    setLoading(false);
    onOpenChange(false);
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            Supprimer le rôle ?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Vous êtes sur le point de supprimer le rôle <strong>{role?.name}</strong>. 
            Cette action est irréversible et pourrait affecter les utilisateurs assignés à ce rôle.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Annuler</AlertDialogCancel>
          <AlertDialogAction 
            onClick={(e) => {
              e.preventDefault(); // Empêche la fermeture auto pour gérer le loading
              handleConfirm();
            }}
            className="bg-destructive hover:bg-destructive/90"
            disabled={loading}
          >
            {loading ? "Suppression..." : "Supprimer définitivement"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// ==========================================
// 🔹 COMPOSANT PRINCIPAL: Page Rôles
// ==========================================
export default function Roles() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  
  // États pour les modales
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [deletingRole, setDeletingRole] = useState<Role | null>(null);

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

  // Handlers
  const handleCreateClick = () => {
    setEditingRole(null); // Mode création
    setIsFormOpen(true);
  };

  const handleEditClick = (role: Role) => {
    setEditingRole(role); // Mode édition
    setIsFormOpen(true);
  };

  const handleDeleteClick = (role: Role) => {
    setDeletingRole(role);
  };

  const confirmDelete = async () => {
    if (!deletingRole) return;
    try {
      await rolesService.deleteRole(deletingRole.id);
      await fetchRoles(); // Rafraîchir la liste
    } catch (error) {
      console.error("Erreur suppression", error);
      alert("Impossible de supprimer ce rôle (peut-être est-il assigné ?)");
    }
  };

  const user = authService.getUser();
  
  // 🔹 MODIFICATION ICI : Ajout de 'MANAGER' dans la liste des autorisations
  const canModify = ['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(user?.role.name || '');

  if (loading && roles.length === 0) return (
    <div className="p-6 flex justify-center items-center h-full">
      <p className="text-muted-foreground animate-pulse">Chargement des rôles...</p>
    </div>
  );

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Gestion des Rôles"
        description="Définissez les niveaux d'accès et les permissions pour les utilisateurs."
        actions={
          // Si vous voulez que le MANAGER puisse aussi créer, vous pouvez conditionner ce bouton :
          // {canModify && ( ... )}
          // Pour l'instant, il reste visible pour tout le monde comme dans votre code original
          <Button className="gap-2" onClick={handleCreateClick}>
            <Plus className="w-4 h-4" />
            Créer un rôle
          </Button>
        }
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
                         {(!role.permissions || role.permissions.length === 0) && (
                          <span className="text-xs text-muted-foreground">-</span>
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
                        {canModify && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 hover:text-primary"
                            onClick={() => handleEditClick(role)}
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                        )}
                        
                        {/* Protection : On ne supprime pas SUPER_ADMIN */}
                        {canModify && role.name !== 'SUPER_ADMIN' && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={() => handleDeleteClick(role)}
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

        {/* Info Box */}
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

      {/* Modale Formulaire (Création / Edition) */}
      <RoleFormModal 
        open={isFormOpen} 
        onOpenChange={setIsFormOpen}
        initialData={editingRole}
        onSuccess={fetchRoles}
      />

      {/* Modale Confirmation Suppression */}
      <DeleteRoleDialog 
        open={!!deletingRole}
        role={deletingRole}
        onOpenChange={(open) => !open && setDeletingRole(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}