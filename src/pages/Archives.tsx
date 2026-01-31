import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";

import {
  Search,
  MoreVertical,
  RefreshCcw,
  Trash2,
  Loader2,
  X,
  AlertTriangle,
  ArrowLeft,
  ArrowUpDown,
  FileText,
  History
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { documentService, Document } from "@/services/document.service";
import { authService } from "@/services/authService";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

/* -------------------- Helpers -------------------- */

const formatFileSize = (bytes?: number) => {
  if (!bytes) return "0 B";
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return (bytes / Math.pow(1024, i)).toFixed(1) + " " + ["B", "KB", "MB", "GB"][i];
};

const getFileIcon = (filename: string) => {
  const ext = filename?.split('.').pop()?.toLowerCase() || '';
  if (ext === 'pdf') return '/png/pdf.png';
  if (['jpg', 'jpeg', 'png', 'webp'].includes(ext)) return '/png/image.png';
  if (['doc', 'docx'].includes(ext)) return '/png/word.png';
  if (['xls', 'xlsx', 'csv'].includes(ext)) return '/png/excel.png';
  return '/png/file.png';
};

/* -------------------- Component -------------------- */

export default function Archives() {
  const navigate = useNavigate();
  const isAdmin = authService.isAdmin();

  /* State */
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [date, setDate] = useState("");
  const [sort, setSort] = useState<"asc" | "desc">("desc");
  const [selected, setSelected] = useState<string[]>([]);

  const [confirm, setConfirm] = useState<{
    open: boolean;
    title: string;
    description: string;
    actionText: string;
    variant: "default" | "destructive";
    onConfirm: () => Promise<void>;
  }>({
    open: false,
    title: "",
    description: "",
    actionText: "",
    variant: "default",
    onConfirm: async () => {},
  });

  /* Fetch */
  const loadArchives = useCallback(async () => {
    try {
      setLoading(true);
      const data = await documentService.findArchived();
      setDocuments(data);
      setSelected([]);
    } catch {
      toast.error("Impossible de charger les archives");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadArchives();
  }, [loadArchives]);

  /* Filters */
  const filteredDocs = useMemo(() => {
    return documents
      .filter((d) => {
        const q = search.toLowerCase();
        const matchSearch =
          !q ||
          d.originalName?.toLowerCase().includes(q) ||
          d.tags?.some((t) => t.toLowerCase().includes(q));

        const docDate = d.updatedAt?.split("T")[0];
        return matchSearch && (!date || docDate === date);
      })
      .sort((a, b) => {
        const da = new Date(a.updatedAt || a.createdAt).getTime();
        const db = new Date(b.updatedAt || b.createdAt).getTime();
        return sort === "desc" ? db - da : da - db;
      });
  }, [documents, search, date, sort]);

  /* Actions */
  const confirmAction = (config: Omit<typeof confirm, "open">) =>
    setConfirm({ ...config, open: true });

  const restoreDocs = (ids: string[]) =>
    confirmAction({
      title: "Restaurer les documents",
      description: `Voulez-vous restaurer ${ids.length} document(s) vers la bibliothèque active ?`,
      actionText: "Restaurer",
      variant: "default",
      onConfirm: async () => {
        await Promise.all(ids.map(documentService.restoreArchive));
        toast.success("Documents restaurés");
        loadArchives();
      },
    });

  const deleteDocs = (ids: string[]) =>
    confirmAction({
      title: "Suppression définitive",
      description: "Cette action est irréversible. Les fichiers seront définitivement effacés du serveur.",
      actionText: "Supprimer définitivement",
      variant: "destructive",
      onConfirm: async () => {
        await Promise.all(ids.map(documentService.permanentDelete));
        toast.success("Documents supprimés");
        loadArchives();
      },
    });

  return (
    <div className="p-6 space-y-8 max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* Header */}
      <div className="flex flex-col gap-6">
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => navigate("/documents")} 
          className="w-fit hover:bg-slate-100 rounded-xl px-4 text-slate-500 font-bold uppercase text-[10px] tracking-widest"
        >
          <ArrowLeft className="w-3 h-3 mr-2" /> Retour Documents
        </Button>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <div className="w-2 h-16 rounded-full bg-slate-900" />
            <div>
              <h1 className="text-4xl font-black tracking-tighter text-slate-900 uppercase leading-none">
                Archives
              </h1>
              <div className="flex items-center gap-4 mt-2">
                <Badge variant="secondary" className="bg-slate-100 text-slate-500 border-none rounded-lg px-2 py-0.5 text-[10px] font-bold">
                  {documents.length} FICHIERS ARCHIVÉS
                </Badge>
                <p className="text-slate-400 text-sm font-medium italic">Zone de stockage sécurisée</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Toolbar - Styling dynamic selection */}
      <Card className={cn(
        "border-slate-100 shadow-xl transition-all duration-300 rounded-[2rem] overflow-hidden",
        selected.length > 0 ? "ring-2 ring-slate-900 border-transparent" : "bg-white/80"
      )}>
        <CardContent className="p-4 flex flex-wrap gap-4 items-center justify-between">
          <div className="flex gap-3 flex-1 max-w-2xl">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                className="pl-9 bg-slate-50 border-none h-11 rounded-xl focus-visible:ring-slate-900"
                placeholder="Rechercher dans les archives..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Input 
              type="date" 
              className="w-44 bg-slate-50 border-none h-11 rounded-xl focus-visible:ring-slate-900" 
              value={date} 
              onChange={(e) => setDate(e.target.value)} 
            />
            <Button 
              variant="outline" 
              size="icon" 
              className="h-11 w-11 rounded-xl border-slate-100"
              onClick={() => setSort(sort === "asc" ? "desc" : "asc")}
            >
              <ArrowUpDown className={cn("w-4 h-4 transition-transform", sort === "asc" && "rotate-180")} />
            </Button>
          </div>

          {selected.length > 0 && (
            <div className="flex items-center gap-2 bg-slate-900 text-white p-1.5 rounded-2xl animate-in zoom-in duration-200">
              <span className="text-[10px] font-black px-3 uppercase tracking-widest">{selected.length} Sélectionnés</span>
              <div className="h-4 w-px bg-white/20 mx-1" />
              <Button size="sm" variant="ghost" className="text-white hover:bg-white/10 rounded-xl font-bold text-[10px] uppercase" onClick={() => restoreDocs(selected)}>
                <RefreshCcw className="w-3.5 h-3.5 mr-2" /> Restaurer
              </Button>
              {isAdmin && (
                <Button size="sm" variant="ghost" className="text-red-400 hover:bg-red-500/10 rounded-xl font-bold text-[10px] uppercase" onClick={() => deleteDocs(selected)}>
                  <Trash2 className="w-3.5 h-3.5 mr-2" /> Supprimer
                </Button>
              )}
              <Button size="icon" variant="ghost" className="text-white hover:bg-white/10 rounded-xl h-8 w-8" onClick={() => setSelected([])}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Table Section */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden min-h-[400px]">
        <table className="w-full text-sm">
          <thead className="bg-slate-50/50 border-b border-slate-100">
            <tr>
              <th className="p-6 w-12">
                <Checkbox
                  checked={selected.length === filteredDocs.length && filteredDocs.length > 0}
                  onCheckedChange={() =>
                    setSelected(
                      selected.length === filteredDocs.length ? [] : filteredDocs.map((d) => d.id)
                    )
                  }
                  className="rounded-md border-slate-300 data-[state=checked]:bg-slate-900 data-[state=checked]:border-slate-900"
                />
              </th>
              <th className="text-left font-bold text-slate-400 uppercase text-[10px] tracking-widest p-4">Document</th>
              <th className="text-center font-bold text-slate-400 uppercase text-[10px] tracking-widest p-4">Catégorie</th>
              <th className="text-center font-bold text-slate-400 uppercase text-[10px] tracking-widest p-4">Taille</th>
              <th className="text-center font-bold text-slate-400 uppercase text-[10px] tracking-widest p-4">Archivé le</th>
              <th className="text-right font-bold text-slate-400 uppercase text-[10px] tracking-widest p-4 pr-10">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-50">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-32 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 className="w-8 h-8 animate-spin text-slate-900" />
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Synchronisation...</p>
                  </div>
                </td>
              </tr>
            ) : filteredDocs.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-40 text-center">
                  <div className="flex flex-col items-center gap-3 opacity-20 grayscale">
                    <History className="w-12 h-12" />
                    <p className="font-black text-xl uppercase tracking-tighter">Archive vide</p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredDocs.map((doc) => (
                <tr 
                  key={doc.id} 
                  className={cn(
                    "group transition-all hover:bg-slate-50/50",
                    selected.includes(doc.id) && "bg-slate-50"
                  )}
                >
                  <td className="p-6 text-center">
                    <Checkbox
                      checked={selected.includes(doc.id)}
                      onCheckedChange={() =>
                        setSelected((p) =>
                          p.includes(doc.id) ? p.filter((i) => i !== doc.id) : [...p, doc.id]
                        )
                      }
                      className="rounded-md border-slate-300 data-[state=checked]:bg-slate-900 data-[state=checked]:border-slate-900"
                    />
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-4">
                      <img src={getFileIcon(doc.originalName)} className="w-9 h-9 object-contain grayscale opacity-60 group-hover:opacity-100 group-hover:grayscale-0 transition-all" alt="" />
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-900 uppercase tracking-tight truncate max-w-[240px]">
                          {doc.originalName}
                        </span>
                        <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest flex items-center gap-1">
                          ID: {doc.id.substring(0, 8)}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-center">
                    <Badge variant="outline" className="border-slate-200 text-slate-400 rounded-lg text-[9px] font-bold uppercase">
                      {doc.category?.name || "Sans catégorie"}
                    </Badge>
                  </td>
                  <td className="p-4 text-center font-bold text-slate-500 text-xs">
                    {formatFileSize(doc.size)}
                  </td>
                  <td className="p-4 text-center text-slate-400 text-xs font-medium">
                    {new Date(doc.updatedAt || "").toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </td>
                  <td className="p-4 text-right pr-10">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="icon" variant="ghost" className="rounded-xl hover:bg-white hover:shadow-md">
                          <MoreVertical className="w-4 h-4 text-slate-400" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="rounded-2xl border-slate-100 shadow-xl p-2">
                        <DropdownMenuItem className="rounded-xl gap-3 font-bold text-xs uppercase py-2.5" onClick={() => restoreDocs([doc.id])}>
                          <RefreshCcw className="w-4 h-4 text-slate-900" /> Restaurer
                        </DropdownMenuItem>
                        {isAdmin && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="rounded-xl gap-3 font-bold text-xs uppercase py-2.5 text-red-600 focus:bg-red-50" onClick={() => deleteDocs([doc.id])}>
                              <Trash2 className="w-4 h-4" /> Supprimer définitivement
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Confirmation modal */}
      <AlertDialog open={confirm.open} onOpenChange={(v) => setConfirm((p) => ({ ...p, open: v }))}>
        <AlertDialogContent className="rounded-[2.5rem] border-none shadow-2xl p-8">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl font-black uppercase tracking-tighter flex items-center gap-3">
              {confirm.variant === "destructive" ? (
                <div className="p-3 bg-red-50 rounded-2xl"><AlertTriangle className="text-red-600 w-6 h-6" /></div>
              ) : (
                <div className="p-3 bg-slate-50 rounded-2xl"><RefreshCcw className="text-slate-900 w-6 h-6" /></div>
              )}
              {confirm.title}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-slate-500 font-medium pt-2">
              {confirm.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-3 mt-6">
            <AlertDialogCancel className="rounded-2xl border-slate-100 font-bold uppercase text-xs">Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirm.onConfirm}
              className={cn(
                "rounded-2xl font-bold uppercase text-xs px-8 h-11 transition-all",
                confirm.variant === "destructive" ? "bg-red-600 hover:bg-red-700" : "bg-slate-900 hover:bg-black"
              )}
            >
              {confirm.actionText}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}