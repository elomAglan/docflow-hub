import { useState, useEffect, useMemo } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { 
  Database, RefreshCw, Search, 
  ExternalLink, History, Calendar as CalendarIcon, X
} from 'lucide-react';
import { 
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription 
} from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format, isWithinInterval, startOfDay, endOfDay } from 'date-fns';
import { fr } from 'date-fns/locale';
import { AuditService, AuditLog } from '@/services/audit.service';
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { DateRange } from "react-day-picker";

export default function Audit() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: undefined,
    to: undefined,
  });

  const fetchLogs = async () => {
    try {
      setIsLoading(true);
      const response = await AuditService.getAll({ page: 1, limit: 200 });
      setLogs(response.data);
    } catch (error) {
      toast.error("Erreur lors du chargement des journaux");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchLogs(); }, []);

  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      const matchesSearch = 
        log.userName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.action?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.documentName?.toLowerCase().includes(searchTerm.toLowerCase());

      if (!dateRange?.from) return matchesSearch;

      const logDate = new Date(log.createdAt);
      const start = startOfDay(dateRange.from);
      const end = dateRange.to ? endOfDay(dateRange.to) : endOfDay(dateRange.from);

      return matchesSearch && isWithinInterval(logDate, { start, end });
    });
  }, [logs, searchTerm, dateRange]);

  const getActionBadge = (action: string) => {
    const styles: Record<string, string> = {
      CREATE: "bg-emerald-50 text-emerald-700 border-emerald-100",
      DELETE: "bg-red-50 text-red-700 border-red-100",
      UPDATE: "bg-blue-50 text-blue-700 border-blue-100",
      LOGIN: "bg-amber-50 text-amber-700 border-amber-100",
    };
    return (
      <Badge variant="outline" className={`${styles[action] || "bg-slate-50"} text-[10px] font-bold px-2 py-0`}>
        {action}
      </Badge>
    );
  };

  return (
    <div className="h-full flex flex-col space-y-3 overflow-hidden p-6">
      <div className="flex-shrink-0">
        <PageHeader title="Traçabilité" description="Analyse des activités et historique des fichiers" />
      </div>

      <Card className="flex-shrink-0 shadow-sm border-slate-200 bg-slate-50/30">
        <CardContent className="p-2 px-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={fetchLogs} className="h-9 bg-white">
              <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              Actualiser
            </Button>

            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className={cn(
                    "h-9 justify-start text-left font-normal bg-white w-[240px]",
                    !dateRange?.from && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4 text-slate-500" />
                  {dateRange?.from ? (
                    dateRange.to ? (
                      <>{format(dateRange.from, "dd/MM/yy")} - {format(dateRange.to, "dd/MM/yy")}</>
                    ) : (
                      format(dateRange.from, "dd/MM/yy")
                    )
                  ) : (
                    <span>Filtrer par date</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  initialFocus
                  mode="range"
                  defaultMonth={dateRange?.from}
                  selected={dateRange}
                  onSelect={setDateRange}
                  numberOfMonths={2}
                  locale={fr}
                />
              </PopoverContent>
            </Popover>

            {dateRange?.from && (
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setDateRange(undefined)}
                className="h-9 px-2 text-slate-500 hover:text-red-500"
              >
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>

          <div className="relative max-w-sm w-full">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              className="h-9 bg-white pl-9" 
              placeholder="Rechercher fichier, acteur ou action..." 
              value={searchTerm} 
              onChange={(e) => setSearchTerm(e.target.value)} 
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar">
        {isLoading ? (
          <div className="flex justify-center py-20 text-muted-foreground text-sm">Chargement...</div>
        ) : filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 opacity-30 text-center">
            <History className="w-12 h-12 mb-3" />
            <p className="text-sm font-medium">Aucun résultat</p>
          </div>
        ) : (
          <div className="bg-card rounded-md border border-slate-200 shadow-sm overflow-hidden">
            <Table>
              <TableHeader className="bg-slate-50/50">
                <TableRow>
                  <TableHead className="text-[11px] uppercase font-bold p-3">Date</TableHead>
                  <TableHead className="text-[11px] uppercase font-bold p-3">Acteur</TableHead>
                  <TableHead className="text-[11px] uppercase font-bold p-3">Action</TableHead>
                  <TableHead className="text-[11px] uppercase font-bold p-3">Fichier / Ressource</TableHead>
                  <TableHead className="text-right p-3">Détails</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLogs.map((log) => (
                  <TableRow key={log.id} className="hover:bg-slate-50/30 transition-colors">
                    <td className="p-3 text-sm text-slate-600">
                      {format(new Date(log.createdAt), 'dd MMM yyyy HH:mm', { locale: fr })}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
                        <div className="w-6 h-6 rounded bg-slate-100 flex items-center justify-center text-[10px] text-slate-500 border border-slate-200 uppercase font-bold">
                          {log.userName?.substring(0,2)}
                        </div>
                        {log.userName}
                      </div>
                    </td>
                    <td className="p-3">{getActionBadge(log.action)}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-2 text-sm text-slate-500 truncate max-w-[300px]">
                        <Database className="w-3.5 h-3.5 opacity-40 shrink-0" />
                        <span className={log.documentName ? "text-slate-900 font-medium" : ""}>
                          {log.documentName || log.categoryName || 'Système'}
                        </span>
                      </div>
                    </td>
                    <td className="p-3 text-right">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setSelectedLog(log)}>
                        <ExternalLink className="w-4 h-4 text-slate-400" />
                      </Button>
                    </td>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <Sheet open={!!selectedLog} onOpenChange={() => setSelectedLog(null)}>
        <SheetContent className="sm:max-w-lg">
          <SheetHeader className="border-b pb-4 mb-6">
            <SheetTitle className="flex items-center gap-2 text-xl font-bold">
              <History className="w-5 h-5" /> Inspection
            </SheetTitle>
            <SheetDescription className="text-xs font-mono pt-1">ID: {selectedLog?.id}</SheetDescription>
          </SheetHeader>
          
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                <p className="text-slate-400 text-[10px] font-bold uppercase mb-1">Date précise</p>
                <p className="text-sm font-medium">{selectedLog && format(new Date(selectedLog.createdAt), 'PPPP p', { locale: fr })}</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                <p className="text-slate-400 text-[10px] font-bold uppercase mb-1">Adresse IP</p>
                <p className="text-sm font-mono text-blue-600 font-bold">{String(selectedLog?.metadata?.ip ?? 'Interne')}</p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-slate-500 text-[10px] font-bold uppercase px-1">Métadonnées JSON</p>
              <div className="bg-slate-900 rounded-xl p-5 overflow-hidden">
                <pre className="text-emerald-400 text-[11px] font-mono overflow-x-auto leading-relaxed scrollbar-hide">
                  {JSON.stringify(selectedLog?.metadata, null, 2)}
                </pre>
              </div>
            </div>

            <Button onClick={() => setSelectedLog(null)} className="w-full bg-slate-900 h-11">Fermer</Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}