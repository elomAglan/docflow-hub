import { useEffect, useState, useCallback, useMemo } from 'react';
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
  ShieldCheck,
  FileText,
  Folder,
  Users,
  LogIn,
  LogOut,
  Info,
  Calendar,
  Fingerprint,
  Database
} from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { AuditService, AuditLog, AuditAction } from '@/services/audit.service';

export default function Audit() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const LIMIT = 20;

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

  /**
   * Identifie visuellement l'objet de l'action
   */
  const renderTarget = (log: AuditLog) => {
    const { action, documentName, categoryName, departmentName, metadata, userName } = log;

    if (action === AuditAction.LOGIN || action === AuditAction.LOGOUT) {
      return (
        <div className="flex items-center gap-2">
          {action === AuditAction.LOGIN ? (
            <LogIn className="w-3.5 h-3.5 text-amber-500" />
          ) : (
            <LogOut className="w-3.5 h-3.5 text-slate-400" />
          )}
          <span className="text-xs font-medium">
            Session de <span className="text-blue-600 font-semibold">{userName || 'Utilisateur'}</span>
          </span>
          {metadata?.ip && <span className="text-[10px] opacity-60 italic">({metadata.ip})</span>}
        </div>
      );
    }

    if (metadata?.targetUserName) {
      return (
        <div className="flex items-center gap-2">
          <Users className="w-3.5 h-3.5 text-blue-500" />
          <span className="font-medium text-blue-600">{metadata.targetUserName}</span>
        </div>
      );
    }

    if (documentName) {
      return (
        <div className="flex items-center gap-2">
          <FileText className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="truncate max-w-[200px]" title={documentName}>{documentName}</span>
        </div>
      );
    }

    if (categoryName) {
      return (
        <div className="flex items-center gap-2">
          <Folder className="w-3.5 h-3.5 text-muted-foreground" />
          <span>{categoryName}</span>
        </div>
      );
    }

    if (departmentName) {
      return (
        <div className="flex items-center gap-2">
          <Users className="w-3.5 h-3.5 text-muted-foreground" />
          <span>{departmentName}</span>
        </div>
      );
    }

    return <span className="text-muted-foreground italic text-[10px]">Système</span>;
  };

  const getActionBadge = (action: string, archived?: boolean) => {
    if (archived) return <Badge variant="secondary" className="bg-slate-100 text-slate-500 border-slate-200 text-[10px]">Archivé</Badge>;

    const styles: Record<string, string> = {
      CREATE: "bg-green-500/10 text-green-600 border-green-200",
      DELETE: "bg-red-500/10 text-red-600 border-red-200",
      UPDATE: "bg-blue-500/10 text-blue-600 border-blue-200",
      DOWNLOAD: "bg-purple-500/10 text-purple-600 border-purple-200",
      LOGIN: "bg-amber-500/10 text-amber-600 border-amber-200",
      LOGOUT: "bg-slate-500/10 text-slate-600 border-slate-200",
    };

    return (
      <Badge className={`${styles[action] || "bg-gray-100 text-gray-600"} border hover:bg-transparent shadow-none text-[10px] font-bold`}>
        {action}
      </Badge>
    );
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity?.toLowerCase()) {
      case 'critical': return <AlertCircle className="w-4 h-4 text-red-500" />;
      case 'warning': return <AlertCircle className="w-4 h-4 text-amber-500" />;
      default: return <ShieldCheck className="w-4 h-4 text-blue-600" />;
    }
  };

  const filteredLogs = useMemo(() => {
    const s = searchTerm.toLowerCase();
    return logs.filter(log => 
      log.userName?.toLowerCase().includes(s) || 
      log.documentName?.toLowerCase().includes(s) ||
      log.action?.toLowerCase().includes(s)
    );
  }, [logs, searchTerm]);

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      <PageHeader
        title="Journal d'Audit"
        description="Suivi en temps réel des activités et des accès au portail."
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={fetchLogs} disabled={isLoading}>
              <Filter className="w-4 h-4 mr-2" /> Actualiser
            </Button>
            <Button variant="outline" size="sm">
              <Download className="w-4 h-4 mr-2" /> Exporter
            </Button>
          </div>
        }
      />

      <div className="flex items-center justify-between gap-4">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Rechercher un utilisateur, un fichier ou LOGIN..." 
            className="pl-10 bg-background"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      <Card className="border-none shadow-md bg-card/50 backdrop-blur-sm">
        <CardHeader className="border-b pb-4">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <History className="w-5 h-5 text-primary" />
            Flux d'activités
            <Badge variant="secondary" className="font-mono text-xs">{total} entrées</Badge>
          </CardTitle>
        </CardHeader>
        
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-24 gap-3">
              <Loader2 className="w-10 h-10 animate-spin text-primary/60" />
              <p className="text-sm font-medium text-muted-foreground">Chargement des événements...</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/30">
                  <TableRow>
                    <TableHead className="w-[180px] pl-6">Horodatage</TableHead>
                    <TableHead>Acteur (Utilisateur)</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Cible / Ressource</TableHead>
                    <TableHead className="text-right pr-6">Détails</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.map((log) => (
                    <TableRow key={log.id} className="group hover:bg-muted/20 transition-colors">
                      <TableCell className="text-xs font-mono text-muted-foreground pl-6">
                        {format(new Date(log.createdAt), 'dd/MM/yyyy HH:mm:ss', { locale: fr })}
                      </TableCell>
                      
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-semibold text-sm flex items-center gap-2">
                            {getSeverityIcon(log.severity)}
                            {log.userName}
                          </span>
                          <span className="text-[10px] font-bold text-muted-foreground/70 uppercase tracking-tighter pl-6">
                            {log.userRole || 'USER'}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell>
                        {getActionBadge(log.action, log.archived)}
                      </TableCell>
                      
                      <TableCell className="max-w-[300px] text-sm">
                        {renderTarget(log)}
                      </TableCell>

                      <TableCell className="text-right pr-6">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 rounded-full hover:bg-primary/10 transition-all"
                          onClick={() => setSelectedLog(log)}
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination */}
              <div className="flex items-center justify-between px-6 py-4 border-t bg-muted/10">
                <p className="text-xs text-muted-foreground italic">
                  Affichage de {filteredLogs.length} logs sur {total}
                </p>
                <div className="flex items-center gap-2">
                  <Button 
                    variant="outline" size="sm" 
                    disabled={page === 1} 
                    onClick={() => setPage(p => p - 1)}
                  >
                    Précédent
                  </Button>
                  <div className="text-xs font-medium px-2">
                    Page {page} / {Math.ceil(total / LIMIT) || 1}
                  </div>
                  <Button 
                    variant="outline" size="sm"
                    disabled={page * LIMIT >= total}
                    onClick={() => setPage(p => p + 1)}
                  >
                    Suivant
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* --- COMPOSANT DE DÉTAIL (SHEET) --- */}
      <Sheet open={!!selectedLog} onOpenChange={() => setSelectedLog(null)}>
        <SheetContent className="sm:max-w-md overflow-y-auto border-l shadow-2xl">
          <SheetHeader className="border-b pb-4 mb-6">
            <SheetTitle className="flex items-center gap-2 text-xl">
              <Info className="w-5 h-5 text-primary" />
              Détails de l'événement
            </SheetTitle>
            <SheetDescription className="font-mono text-[10px]">
              UUID: {selectedLog?.id}
            </SheetDescription>
          </SheetHeader>

          {selectedLog && (
            <div className="space-y-6">
              {/* Section Temps et IP */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 rounded-lg bg-muted/50 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-muted-foreground flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Date
                  </span>
                  <p className="text-xs font-medium italic">
                    {format(new Date(selectedLog.createdAt), 'PPPP à HH:mm:ss', { locale: fr })}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-muted/50 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-muted-foreground flex items-center gap-1">
                    <Fingerprint className="w-3 h-3" /> Adresse IP
                  </span>
                  <p className="text-xs font-mono">{selectedLog.metadata?.ip || 'N/A'}</p>
                </div>
              </div>

              {/* Section Acteur */}
              <div className="space-y-2">
                <h4 className="text-[10px] font-bold uppercase text-muted-foreground px-1">Auteur de l'action</h4>
                <div className="flex items-center gap-3 p-3 rounded-lg border bg-card">
                  <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold">
                    {selectedLog.userName?.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-bold">{selectedLog.userName}</p>
                    <p className="text-xs text-muted-foreground uppercase">{selectedLog.userRole}</p>
                  </div>
                </div>
              </div>

              {/* Section Données Brutes */}
              <div className="space-y-2">
                <h4 className="text-[10px] font-bold uppercase text-muted-foreground px-1 flex items-center gap-1">
                  <Database className="w-3 h-3" /> Métadonnées JSON
                </h4>
                <div className="relative group">
                  <pre className="p-4 rounded-md bg-slate-950 text-slate-50 text-[11px] font-mono overflow-x-auto border shadow-inner leading-relaxed">
                    {JSON.stringify(selectedLog.metadata, null, 2)}
                  </pre>
                </div>
              </div>

              <div className="p-4 bg-amber-50 rounded-lg border border-amber-100 flex gap-3">
                <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
                <p className="text-[11px] text-amber-800 leading-tight">
                  Cet enregistrement est certifié intègre. Toute action enregistrée dans l'audit ne peut être supprimée ou modifiée.
                </p>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}