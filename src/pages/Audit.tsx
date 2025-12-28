import { useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Download, 
  Search, 
  Filter, 
  FileText, 
  User, 
  ShieldCheck, 
  AlertCircle,
  History,
  ExternalLink
} from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

// Types pour les entrées d'audit
interface AuditLog {
  id: string;
  user: string;
  role: string;
  action: "CREATE" | "DELETE" | "UPDATE" | "LOGIN" | "DOWNLOAD";
  target: string;
  timestamp: string;
  ipAddress: string;
  severity: "info" | "warning" | "critical";
}

const AUDIT_DATA: AuditLog[] = [
  {
    id: "1",
    user: "Jean Dupont",
    role: "Super Admin",
    action: "DELETE",
    target: "Facture_2023_Q4.pdf",
    timestamp: "2024-03-24 14:35:22",
    ipAddress: "192.168.1.45",
    severity: "critical"
  },
  {
    id: "2",
    user: "Marie Sophie",
    role: "Manager",
    action: "CREATE",
    target: "Nouvelle Catégorie: Marketing",
    timestamp: "2024-03-24 12:10:05",
    ipAddress: "192.168.1.12",
    severity: "info"
  },
  {
    id: "3",
    user: "Lucas Bernard",
    role: "Utilisateur",
    action: "LOGIN",
    target: "Session Web",
    timestamp: "2024-03-24 09:00:15",
    ipAddress: "82.124.5.67",
    severity: "info"
  },
  {
    id: "4",
    user: "Admin Système",
    role: "Super Admin",
    action: "UPDATE",
    target: "Permissions Rôle: Manager",
    timestamp: "2024-03-23 16:45:30",
    ipAddress: "127.0.0.1",
    severity: "warning"
  },
  {
    id: "5",
    user: "Marie Sophie",
    role: "Manager",
    action: "DOWNLOAD",
    target: "Strategie_2024.docx",
    timestamp: "2024-03-23 11:20:00",
    ipAddress: "192.168.1.12",
    severity: "info"
  }
];

export default function Audit() {
  const [searchTerm, setSearchTerm] = useState("");

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'CREATE': return <Badge className="bg-green-500/10 text-green-600 border-green-200">Création</Badge>;
      case 'DELETE': return <Badge variant="destructive">Suppression</Badge>;
      case 'UPDATE': return <Badge className="bg-blue-500/10 text-blue-600 border-blue-200">Modification</Badge>;
      case 'LOGIN': return <Badge variant="outline">Connexion</Badge>;
      case 'DOWNLOAD': return <Badge className="bg-purple-500/10 text-purple-600 border-purple-200">Téléchargement</Badge>;
      default: return <Badge variant="secondary">{action}</Badge>;
    }
  };

  const getSeverityIcon = (severity: string) => {
    if (severity === 'critical') return <AlertCircle className="w-4 h-4 text-red-500" />;
    if (severity === 'warning') return <AlertCircle className="w-4 h-4 text-amber-500" />;
    return <ShieldCheck className="w-4 h-4 text-blue-500" />;
  };

  const filteredLogs = AUDIT_DATA.filter(log => 
    log.user.toLowerCase().includes(searchTerm.toLowerCase()) || 
    log.target.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Journal d'Audit"
        description="Consultez l'historique complet des actions effectuées sur la plateforme."
        actions={
          <div className="flex gap-2">
            <Button variant="outline" className="gap-2">
              <Filter className="w-4 h-4" />
              Filtrer
            </Button>
            <Button variant="outline" className="gap-2">
              <Download className="w-4 h-4" />
              Exporter CSV
            </Button>
          </div>
        }
      />

      <div className="grid gap-6">
        {/* Barre de recherche rapide */}
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Rechercher un utilisateur ou une action..." 
            className="pl-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <Card className="shadow-sm border-none bg-card/60 backdrop-blur">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-medium flex items-center gap-2">
              <History className="w-5 h-5 text-primary" />
              Événements récents
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-[180px]">Date & Heure</TableHead>
                  <TableHead>Utilisateur</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Cible</TableHead>
                  <TableHead>Adresse IP</TableHead>
                  <TableHead className="text-right">Détails</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLogs.map((log) => (
                  <TableRow key={log.id} className="group">
                    <TableCell className="text-xs font-mono text-muted-foreground">
                      {log.timestamp}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium text-sm flex items-center gap-1.5">
                          {getSeverityIcon(log.severity)}
                          {log.user}
                        </span>
                        <span className="text-[10px] text-muted-foreground uppercase tracking-wider pl-5">
                          {log.role}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {getActionBadge(log.action)}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate font-medium text-sm">
                      {log.target}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {log.ipAddress}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            
            {filteredLogs.length === 0 && (
              <div className="py-20 text-center text-muted-foreground">
                Aucun résultat trouvé pour votre recherche.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}