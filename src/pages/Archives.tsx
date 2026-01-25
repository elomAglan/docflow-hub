import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";

import {
  Archive,
  Search,
  MoreVertical,
  RefreshCcw,
  Trash2,
  Loader2,
  X,
  AlertTriangle,
  ArrowLeft,
  ArrowUpDown,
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

/* -------------------- Helpers -------------------- */

const formatFileSize = (bytes?: number) => {
  if (!bytes) return "0 B";
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return (bytes / Math.pow(1024, i)).toFixed(1) + ["B", "KB", "MB", "GB"][i];
};

const FileIcon = ({ name }: { name?: string }) => {
  const ext = name?.split(".").pop()?.toLowerCase();
  let src = "https://cdn-icons-png.flaticon.com/512/337/337932.png";

  if (ext === "pdf") src = "https://cdn-icons-png.flaticon.com/512/337/337946.png";
  if (["jpg", "jpeg", "png"].includes(ext || ""))
    src = "https://cdn-icons-png.flaticon.com/512/337/337948.png";

  return (
    <div className="relative shrink-0">
      <img src={src} className="w-8 h-8 opacity-70 grayscale" />
      <div className="absolute -bottom-1 -right-1 bg-orange-100 p-0.5 rounded-full border">
        <Archive className="w-2.5 h-2.5 text-orange-600" />
      </div>
    </div>
  );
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
      description: `Restaurer ${ids.length} document(s) ?`,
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
      description: "Cette action est irréversible.",
      actionText: "Supprimer",
      variant: "destructive",
      onConfirm: async () => {
        await Promise.all(ids.map(documentService.permanentDelete));
        toast.success("Documents supprimés");
        loadArchives();
      },
    });

  /* -------------------- UI -------------------- */

  return (
    <div className="p-6 h-[calc(100vh-60px)] flex flex-col gap-4 bg-slate-50/50">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          size="icon"
          variant="outline"
          className="rounded-full bg-white"
          onClick={() => navigate("/documents")}
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>

        <h1 className="text-2xl font-extrabold flex items-center gap-2">
          <Archive className="text-orange-600" /> Coffre-fort des archives
        </h1>
      </div>

      {/* Toolbar */}
      <Card className="bg-white/80">
        <CardContent className="p-4 flex flex-wrap gap-3 justify-between">
          <div className="flex gap-3 flex-1 max-w-xl">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                className="pl-9"
                placeholder="Rechercher..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <Input type="date" className="w-40" value={date} onChange={(e) => setDate(e.target.value)} />

            <Button variant="outline" size="icon" onClick={() => setSort(sort === "asc" ? "desc" : "asc")}>
              <ArrowUpDown className={sort === "asc" ? "rotate-180" : ""} />
            </Button>
          </div>

          {selected.length > 0 && (
            <div className="flex items-center gap-2 bg-orange-50 p-1 rounded-lg border">
              <span className="text-xs font-bold px-2">{selected.length} sélectionné(s)</span>
              <Button size="sm" variant="ghost" onClick={() => restoreDocs(selected)}>
                <RefreshCcw className="w-4 h-4 mr-1" /> Restaurer
              </Button>
              {isAdmin && (
                <Button size="sm" variant="ghost" className="text-red-600" onClick={() => deleteDocs(selected)}>
                  <Trash2 className="w-4 h-4 mr-1" /> Supprimer
                </Button>
              )}
              <Button size="icon" variant="ghost" onClick={() => setSelected([])}>
                <X />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Table */}
      <div className="flex-1 bg-white border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="p-4 w-10">
                <Checkbox
                  checked={selected.length === filteredDocs.length && filteredDocs.length > 0}
                  onCheckedChange={() =>
                    setSelected(
                      selected.length === filteredDocs.length ? [] : filteredDocs.map((d) => d.id)
                    )
                  }
                />
              </th>
              <th className="text-left p-4">Nom</th>
              <th className="text-center p-4">Catégorie</th>
              <th className="text-center p-4">Taille</th>
              <th className="text-center p-4">Date</th>
              <th className="text-right p-4 pr-8">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-24 text-center">
                  <Loader2 className="animate-spin mx-auto text-orange-500" />
                </td>
              </tr>
            ) : filteredDocs.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-32 text-center text-slate-400">
                  Aucun document archivé
                </td>
              </tr>
            ) : (
              filteredDocs.map((doc) => (
                <tr key={doc.id} className={`hover:bg-slate-50 ${selected.includes(doc.id) && "bg-orange-50/40"}`}>
                  <td className="p-4 text-center">
                    <Checkbox
                      checked={selected.includes(doc.id)}
                      onCheckedChange={() =>
                        setSelected((p) =>
                          p.includes(doc.id) ? p.filter((i) => i !== doc.id) : [...p, doc.id]
                        )
                      }
                    />
                  </td>
                  <td className="p-4 flex items-center gap-3">
                    <FileIcon name={doc.originalName} />
                    <span className="truncate max-w-[260px]">{doc.originalName}</span>
                  </td>
                  <td className="p-4 text-center">
                    <Badge variant="secondary">{doc.category?.name || "N/A"}</Badge>
                  </td>
                  <td className="p-4 text-center font-mono text-xs">
                    {formatFileSize(doc.size)}
                  </td>
                  <td className="p-4 text-center">
                    {new Date(doc.updatedAt || "").toLocaleDateString()}
                  </td>
                  <td className="p-4 text-right pr-8">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="icon" variant="ghost">
                          <MoreVertical />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => restoreDocs([doc.id])}>
                          <RefreshCcw className="w-4 h-4 mr-2" /> Restaurer
                        </DropdownMenuItem>
                        {isAdmin && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-red-600" onClick={() => deleteDocs([doc.id])}>
                              <Trash2 className="w-4 h-4 mr-2" /> Supprimer définitivement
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
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              {confirm.variant === "destructive" ? (
                <AlertTriangle className="text-red-600" />
              ) : (
                <RefreshCcw className="text-green-600" />
              )}
              {confirm.title}
            </AlertDialogTitle>
            <AlertDialogDescription>{confirm.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirm.onConfirm}
              className={confirm.variant === "destructive" ? "bg-red-600" : "bg-orange-600"}
            >
              {confirm.actionText}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
