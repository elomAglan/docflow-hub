import { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { 
  Card, CardContent, CardHeader, CardTitle, CardDescription 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Plus, Shield, Edit2, Trash2, Users, Info, AlertTriangle, Loader2 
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

// 🔹 Import de toast pour les notifications
import toast, { Toaster } from 'react-hot-toast';
import { authService } from "@/services/authService";
import { rolesService, Role, Permission } from "@/services/roles.service";

const ALL_PERMISSIONS: Permission[] = ['upload', 'view', 'delete', 'download', 'archive'];

// ==========================================
// 🔹 COMPOSANT: Formulaire Création / Edition
// ==========================================
interface RoleFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: Role | null;
  onSuccess: () => void;
}

function RoleFormModal({ open, onOpenChange, initialData, onSuccess }: RoleFormModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      if (initialData) {
        setName(initialData.name);
        setDescription(initialData.description || '');
        setPermissions(initialData.permissions || []);
      } else {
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
    if (!name) {
        toast.error("Le nom du rôle est obligatoire");
        return;
    }
    setLoading(true);
    try {
      if (initialData) {
        await rolesService.updateRole(initialData.id, { name, description, permissions });
        toast.success("Rôle mis à jour avec succès");
      } else {
        await rolesService.createRole({ name, description, permissions });
        toast.success("Rôle créé avec succès");
      }
      onSuccess();
      onOpenChange(false);
    } catch (err: any) {
      // ✅ Affiche maintenant "Impossible de modifier ce rôle" ou l'erreur du backend
      toast.error(err.message || "Une erreur est survenue");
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
            {isEditMode ? 'Modifiez les détails de ce rôle.' : 'Définissez le nouveau rôle.'}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <label className="text-sm font-medium">Nom du rôle</label>
            <Input 
              placeholder="Ex: MANAGER" 
              value={name} 
              onChange={(e) => setName(e.target.value)}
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
                <label key={p} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="rounded border-gray-300 h-4 w-4"
                    checked={permissions.includes(p)}
                    onChange={() => togglePermission(p)}
                    disabled={loading}
                  />
                  <span className="text-sm capitalize">{p}</span>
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
            {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            {isEditMode ? 'Mettre à jour' : 'Créer'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ==========================================
// 🔹 COMPOSANT PRINCIPAL: Page Rôles
// ==========================================
export default function Roles() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [deletingRole, setDeletingRole] = useState<Role | null>(null);

  const fetchRoles = async () => {
    try {
      const data = await rolesService.getRoles();
      setRoles(data);
    } catch (err: any) {
      toast.error("Erreur de chargement des rôles");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoles();
  }, []);

  const confirmDelete = async () => {
    if (!deletingRole) return;
    try {
      await rolesService.deleteRole(deletingRole.id);
      toast.success("Rôle supprimé");
      setDeletingRole(null);
      await fetchRoles();
    } catch (err: any) {
      // ✅ Affiche maintenant "Impossible de supprimer ce rôle" depuis le backend
      toast.error(err.message || "Erreur lors de la suppression");
    }
  };

  const user = authService.getUser();
  const canModify = ['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(user?.role.name || '');

  return (
    <div className="p-6 space-y-6">
      <Toaster position="top-right" />
      
      <PageHeader
        title="Gestion des Rôles"
        description="Gérez les niveaux d'accès de votre organisation."
        actions={
          <Button className="gap-2" onClick={() => { setEditingRole(null); setIsFormOpen(true); }}>
            <Plus className="w-4 h-4" /> Créer un rôle
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" /> Rôles existants
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Rôle</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Permissions</TableHead>
                <TableHead className="text-center">Utilisateurs</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {roles.map(role => (
                <TableRow key={role.id} className="group">
                  <TableCell className="font-bold">{role.name}</TableCell>
                  <TableCell className="text-muted-foreground italic text-xs">{role.description || "-"}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {role.permissions?.map(perm => (
                        <Badge key={perm} variant="secondary" className="text-[10px] uppercase">{perm}</Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-center">{role.userCount}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      {canModify && (
                        <Button variant="ghost" size="icon" onClick={() => { setEditingRole(role); setIsFormOpen(true); }}>
                          <Edit2 className="w-4 h-4" />
                        </Button>
                      )}
                      {canModify && role.name !== 'SUPER_ADMIN' && (
                        <Button variant="ghost" size="icon" className="text-destructive" onClick={() => setDeletingRole(role)}>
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

      <RoleFormModal 
        open={isFormOpen} 
        onOpenChange={setIsFormOpen}
        initialData={editingRole}
        onSuccess={fetchRoles}
      />

      <AlertDialog open={!!deletingRole} onOpenChange={() => setDeletingRole(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer le rôle {deletingRole?.name} ?</AlertDialogTitle>
            <AlertDialogDescription>Cette action est irréversible.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive hover:bg-destructive/90">
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}