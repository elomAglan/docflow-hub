import { useState } from 'react';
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
  ShieldCheck, 
  ShieldAlert, 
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

// Types pour les rôles
interface Role {
  id: string;
  name: string;
  description: string;
  userCount: number;
  permissions: string[];
  level: 'high' | 'medium' | 'low';
}

const ROLES_DATA: Role[] = [
  {
    id: "1",
    name: "Super Admin",
    description: "Accès total au système, gestion des entreprises et des licences.",
    userCount: 2,
    permissions: ["all_access", "manage_companies", "manage_users", "view_audit"],
    level: 'high'
  },
  {
    id: "2",
    name: "Admin Entreprise",
    description: "Gestion complète des documents et des utilisateurs de son entreprise.",
    userCount: 5,
    permissions: ["manage_docs", "manage_users", "view_audit", "delete_docs"],
    level: 'high'
  },
  {
    id: "3",
    name: "Manager",
    description: "Peut valider des documents et organiser les catégories.",
    userCount: 12,
    permissions: ["manage_docs", "view_docs", "edit_categories"],
    level: 'medium'
  },
  {
    id: "4",
    name: "Utilisateur",
    description: "Peut consulter et uploader des documents standards.",
    userCount: 145,
    permissions: ["view_docs", "upload_docs"],
    level: 'low'
  }
];

export default function Roles() {
  const [roles] = useState<Role[]>(ROLES_DATA);

  const getShieldIcon = (level: string) => {
    switch (level) {
      case 'high': return <ShieldAlert className="w-4 h-4 text-destructive" />;
      case 'medium': return <ShieldCheck className="w-4 h-4 text-blue-500" />;
      default: return <Shield className="w-4 h-4 text-muted-foreground" />;
    }
  };

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Gestion des Rôles"
        description="Définissez les niveaux d'accès et les permissions pour les utilisateurs."
        actions={
          <Button className="gap-2">
            <Plus className="w-4 h-4" />
            Créer un rôle
          </Button>
        }
      />

      <div className="grid gap-6">
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Shield className="w-5 h-5" />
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
                  <TableHead className="w-[250px]">Rôle</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Permissions</TableHead>
                  <TableHead className="text-center">Utilisateurs</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roles.map((role) => (
                  <TableRow key={role.id} className="group">
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {getShieldIcon(role.level)}
                        {role.name}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[300px] text-muted-foreground text-xs">
                      {role.description}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {role.permissions.slice(0, 3).map((perm) => (
                          <Badge key={perm} variant="secondary" className="text-[10px] px-1.5 py-0">
                            {perm.replace('_', ' ')}
                          </Badge>
                        ))}
                        {role.permissions.length > 3 && (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                  +{role.permissions.length - 3}
                                </Badge>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>{role.permissions.slice(3).join(', ')}</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1.5 text-muted-foreground">
                        <Users className="w-3.5 h-3.5" />
                        {role.userCount}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Section Info/Aide */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-blue-50/50 border-blue-100">
            <CardContent className="pt-6 flex gap-4">
              <Info className="w-5 h-5 text-blue-500 shrink-0" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-blue-900">Héritage des rôles</p>
                <p className="text-xs text-blue-700">
                  Les permissions sont cumulatives. Un Admin possède par défaut toutes les permissions du Manager.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}