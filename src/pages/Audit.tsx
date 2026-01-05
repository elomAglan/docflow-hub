import { useEffect, useState, useCallback } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Download, 
  Search, 
  Filter, 
  History,
  ExternalLink,
  Loader2,
  AlertCircle,
  ShieldCheck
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
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { AuditService, AuditLog } from '@/services/audit.service';

export default function Audit() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  // Pagination
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const LIMIT = 20;

  // ------------------------------------------
  // 1. Récupération des données via Axios
  // ------------------------------------------
  const fetchLogs = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await AuditService.getAll({
        page,
        limit: LIMIT,
      });

      setLogs(response.data);
      setTotal(response.meta.total);
    } catch (error: any) {
      console.error("Erreur chargement audit", error.response || error.message);
    } finally {
      setIsLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  // ------------------------------------------
  // 2. Helpers d'affichage (Badges & Icones)
  // ------------------------------------------
  const getActionBadge = (action: string, archived?: boolean) => {
    if (archived) {
      return <Badge className="bg-gray-200 text-gray-800 border-gray-300">Archivé</Badge>;
    }

    switch (action) {
      case 'CREATE':
        return <Badge className="bg-green-500/10 text-green-600 border-green-200 hover:bg-green-500/20">Création</Badge>;
      case 'DELETE':
        return <Badge variant="destructive" className="bg-red-500/10 text-red-600 border-red-200 hover:bg-red-500/20 border">Suppression</Badge>;
      case 'UPDATE':
        return <Badge className="bg-blue-500/10 text-blue-600 border-blue-200 hover:bg-blue-500/20">Modification</Badge>;
      case 'LOGIN':
        return <Badge variant="outline">Connexion</Badge>;
      case 'DOWNLOAD':
        return <Badge className="bg-purple-500/10 text-purple-600 border-purple-200 hover:bg-purple-500/20">Téléchargement</Badge>;
      case 'VIEW':
        return <Badge variant="secondary">Consultation</Badge>;
      case 'ARCHIVE':
        return <Badge className="bg-gray-200 text-gray-800 border-gray-300">Archivé</Badge>;
      default:
        return <Badge variant="secondary">{action}</Badge>;
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return <AlertCircle className="w-4 h-4 text-red-500" />;
      case 'WARNING': return <AlertCircle className="w-4 h-4 text-amber-500" />;
      case 'INFO': 
      default: return <ShieldCheck className="w-4 h-4 text-blue-500" />;
    }
  };

  // ------------------------------------------
  // 3. Filtrage local (texte)
  // ------------------------------------------
  const filteredLogs = logs.filter(log => {
    const search = searchTerm.toLowerCase();
    const targetName = log.documentName || log.categoryName || '';

    return (
      (log.userName || '').toLowerCase().includes(search) || 
      targetName.toLowerCase().includes(search) ||
      (log.action || '').toLowerCase().includes(search)
    );
  });

  // ------------------------------------------
  // 4. UI
  // ------------------------------------------
  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Journal d'Audit"
        description="Consultez l'historique complet des actions effectuées sur la plateforme."
        actions={
          <div className="flex gap-2">
            <Button variant="outline" className="gap-2" onClick={fetchLogs} disabled={isLoading}>
              <Filter className="w-4 h-4" />
              Actualiser
            </Button>
            <Button variant="outline" className="gap-2">
              <Download className="w-4 h-4" />
              Exporter
            </Button>
          </div>
        }
      />

      <div className="grid gap-6">
        {/* Barre de recherche */}
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Rechercher (Utilisateur, Document...)" 
            className="pl-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <Card className="shadow-sm border-none bg-card/60 backdrop-blur">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-medium flex items-center gap-2">
              <History className="w-5 h-5 text-primary" />
              Historique des événements 
              <span className="text-sm font-normal text-muted-foreground ml-2">
                ({total} entrées)
              </span>
            </CardTitle>
          </CardHeader>
          
          <CardContent>
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-20 gap-2">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">Chargement des logs...</p>
              </div>
            ) : (
              <div className="space-y-4">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="w-[180px]">Date & Heure</TableHead>
                      <TableHead>Utilisateur</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Cible</TableHead>
                      <TableHead className="text-right">Détails</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLogs.map((log) => (
                      <TableRow key={log.id} className="group">
                        <TableCell className="text-xs font-mono text-muted-foreground">
                          {format(new Date(log.createdAt), 'dd MMM yyyy HH:mm', { locale: fr })}
                        </TableCell>
                        
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium text-sm flex items-center gap-1.5">
                              {getSeverityIcon(log.severity)}
                              {log.userName || 'Système'}
                            </span>
                            <span className="text-[10px] text-muted-foreground uppercase tracking-wider pl-6">
                              {log.userRole || 'Utilisateur'}
                            </span>
                          </div>
                        </TableCell>
                        
                        <TableCell>{getActionBadge(log.action, log.archived)}</TableCell>
                        
                        <TableCell className="max-w-[200px] truncate font-medium text-sm">
                          {log.documentName ? (
                            <div className="flex items-center gap-1" title={log.documentName}>
                              <span className="truncate">{log.documentName}</span>
                            </div>
                          ) : log.categoryName ? (
                            <span className="text-muted-foreground">Catégorie: {log.categoryName}</span>
                          ) : (
                            <span className="text-muted-foreground italic">Système</span>
                          )}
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
                  <div className="py-12 text-center text-muted-foreground border border-dashed rounded-lg">
                    Aucun événement trouvé pour cette recherche.
                  </div>
                )}

                {total > LIMIT && (
                  <div className="flex items-center justify-end gap-2 pt-2 border-t">
                    <span className="text-xs text-muted-foreground mr-2">
                      Page {page} sur {Math.ceil(total / LIMIT)}
                    </span>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      disabled={page === 1} 
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                    >
                      Précédent
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      disabled={filteredLogs.length < LIMIT && (page * LIMIT) >= total}
                      onClick={() => setPage(p => p + 1)}
                    >
                      Suivant
                    </Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
