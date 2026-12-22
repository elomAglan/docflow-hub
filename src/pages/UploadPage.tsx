import { useState, useRef, useCallback, useEffect } from "react";
import { getErrorMessage } from "@/lib/api";
import { createPortal } from "react-dom"; // Import indispensable pour passer outre les cadres
import { useNavigate } from "react-router-dom";
import {
  Upload, X, FileText, FileImage, FileVideo, File,
  ChevronDown, Tag, Eye, EyeOff, ArrowLeft,
  CheckCircle2, AlertCircle, Loader2, Trash2, Plus
} from "lucide-react";
import { documentService, FileMeta } from "@/services/document.service";
import { CategoryService, Category } from "@/services/category.service";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

/* ─── TYPES ──────────────────────────────────────────────── */

interface FileRow {
  id: string;
  file: File;
  categoryId: string;
  tags: string;
  visibility: "private" | "public";
  status: "idle" | "uploading" | "success" | "error";
  error?: string;
}

/* ─── HELPERS ─────────────────────────────────────────────── */

const fmtSize = (bytes: number) => {
  if (bytes >= 1048576) return (bytes / 1048576).toFixed(1) + " MB";
  if (bytes >= 1024) return (bytes / 1024).toFixed(1) + " KB";
  return bytes + " B";
};

const getFileIcon = (name: string) => {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (["jpg", "jpeg", "png", "gif", "webp", "svg"].includes(ext))
    return <FileImage className="w-4 h-4 text-blue-400" />;
  if (["mp4", "mov", "avi", "mkv"].includes(ext))
    return <FileVideo className="w-4 h-4 text-purple-400" />;
  if (["pdf", "doc", "docx", "txt", "xls", "xlsx", "ppt", "pptx"].includes(ext))
    return <FileText className="w-4 h-4 text-orange-400" />;
  return <File className="w-4 h-4 text-slate-400" />;
};

const uid = () => Math.random().toString(36).slice(2);

/* ─── CATEGORY SELECT (AVEC PORTAL & SMART POSITION) ─────── */

const CategorySelect = ({
  value,
  onChange,
  categories,
}: {
  value: string;
  onChange: (id: string) => void;
  categories: Category[];
}) => {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0, width: 0, isUp: false });
  const triggerRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback(() => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      const menuHeight = 200; // Hauteur max estimée du menu

      // On ouvre vers le haut si pas de place en bas ET assez de place en haut
      const shouldDropUp = spaceBelow < menuHeight && spaceAbove > menuHeight;

      setMenuPos({
        top: shouldDropUp ? rect.top : rect.bottom,
        left: rect.left,
        width: rect.width,
        isUp: shouldDropUp
      });
    }
  }, []);

  useEffect(() => {
    if (open) {
      updatePosition();
      window.addEventListener('scroll', updatePosition, true);
      window.addEventListener('resize', updatePosition);
    }
    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (triggerRef.current && !triggerRef.current.contains(e.target as Node)) {
        // Vérifie aussi si le clic est sur le portal
        const menu = document.getElementById('portal-dropdown');
        if (menu && !menu.contains(e.target as Node)) setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const selected = categories.find(c => c.id === value);

  return (
    <div ref={triggerRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={cn(
          "flex items-center justify-between w-full px-3 py-2 text-xs rounded-lg border transition-all",
          value
            ? "border-slate-300 bg-white text-slate-800 font-medium"
            : "border-dashed border-slate-300 bg-slate-50 text-slate-400"
        )}
      >
        <span className="truncate">
          {selected ? selected.name : "Choisir un dossier…"}
        </span>
        <ChevronDown className={cn("w-3 h-3 ml-1 shrink-0 text-slate-400 transition-transform", open && "rotate-180")} />
      </button>

      {open && createPortal(
        <div
          id="portal-dropdown"
          className={cn(
            "fixed z-[9999] bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150",
            menuPos.isUp ? "origin-bottom" : "origin-top"
          )}
          style={{
            width: menuPos.width,
            left: menuPos.left,
            top: menuPos.isUp ? 'auto' : menuPos.top + 4,
            bottom: menuPos.isUp ? (window.innerHeight - menuPos.top) + 4 : 'auto',
          }}
        >
          <div className="max-h-48 overflow-y-auto py-1">
            {categories.length === 0 ? (
              <p className="px-3 py-2 text-xs text-slate-400 italic">Aucune catégorie</p>
            ) : (
              categories.map(cat => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => { onChange(cat.id); setOpen(false); }}
                  className={cn(
                    "flex items-center gap-2 w-full px-3 py-2 text-xs text-left transition-colors hover:bg-slate-50",
                    value === cat.id ? "bg-slate-100 font-bold text-slate-900" : "text-slate-700"
                  )}
                >
                  <span className={cn("w-2 h-2 rounded-full shrink-0", cat.color || "bg-slate-400")} />
                  {cat.name}
                </button>
              ))
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

/* ─── MAIN PAGE ───────────────────────────────────────────── */

export default function UploadPage() {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  const [rows, setRows] = useState<FileRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [allDone, setAllDone] = useState(false);

  const [globalCategoryId, setGlobalCategoryId] = useState("");
  const [globalVisibility, setGlobalVisibility] = useState<"private" | "public">("private");

  useEffect(() => {
    CategoryService.getAll().then(setCategories).catch(() => {});
  }, []);

  const addFiles = useCallback((files: FileList | File[]) => {
    const newRows: FileRow[] = Array.from(files).map(file => ({
      id: uid(),
      file,
      categoryId: globalCategoryId,
      tags: "",
      visibility: globalVisibility,
      status: "idle",
    }));
    setRows(prev => [...prev, ...newRows]);
    setAllDone(false);
  }, [globalCategoryId, globalVisibility]);

  const updateRow = (id: string, patch: Partial<FileRow>) =>
    setRows(prev => prev.map(r => r.id === id ? { ...r, ...patch } : r));

  const removeRow = (id: string) =>
    setRows(prev => prev.filter(r => r.id !== id));

  const applyGlobalToAll = () => {
    setRows(prev => prev.map(r => ({
      ...r,
      categoryId: globalCategoryId || r.categoryId,
      visibility: globalVisibility,
    })));
    toast.success("Paramètres appliqués à tous");
  };

  const handleUpload = async () => {
    const toUpload = rows.filter(r => r.status === "idle");
    if (!toUpload.length) return;

    if (toUpload.some(r => !r.categoryId)) {
      toast.error("Veuillez choisir une catégorie pour chaque fichier");
      return;
    }

    setUploading(true);
    toUpload.forEach(r => updateRow(r.id, { status: "uploading" }));

    try {
      const filesMetadata: FileMeta[] = toUpload.map(r => ({
        filename: r.file.name,
        categoryId: r.categoryId,
        tags: r.tags || undefined,
        visibility: r.visibility,
      }));

      await documentService.uploadMultiCategory({
        files: toUpload.map(r => r.file),
        filesMetadata,
      });

      toUpload.forEach(r => updateRow(r.id, { status: "success" }));
      setAllDone(true);
      toast.success("Documents envoyés");
    } catch (err) {
      toUpload.forEach(r => updateRow(r.id, { status: "error", error: getErrorMessage(err) }));
      toast.error("Erreur lors de l'envoi");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 md:px-10">
      <div className="max-w-5xl mx-auto mb-8">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-slate-800 mb-6">
          <ArrowLeft className="w-3.5 h-3.5" /> RETOUR
        </button>
        <h1 className="text-2xl font-black uppercase text-slate-900">Upload de documents</h1>
      </div>

      <div className="max-w-5xl mx-auto space-y-6">
        {/* DROPZONE */}
        <div
          onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={e => { e.preventDefault(); setIsDragging(false); if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files); }}
          onClick={() => inputRef.current?.click()}
          className={cn(
            "relative flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed py-12 transition-all cursor-pointer",
            isDragging ? "border-slate-900 bg-slate-100" : "border-slate-300 bg-white hover:border-slate-400"
          )}
        >
          <Upload className="w-8 h-8 text-slate-300" />
          <p className="text-sm font-bold text-slate-600">Glissez ou cliquez pour ajouter des fichiers</p>
          <input ref={inputRef} type="file" multiple className="hidden" onChange={e => e.target.files && addFiles(e.target.files)} />
        </div>

        {/* GLOBAL SETTINGS */}
        {rows.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap gap-4 items-end shadow-sm">
            <div className="w-56">
              <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Dossier Global</p>
              <CategorySelect value={globalCategoryId} onChange={setGlobalCategoryId} categories={categories} />
            </div>
            <div className="w-32">
              <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Visibilité</p>
              <button
                onClick={() => setGlobalVisibility(v => v === "private" ? "public" : "private")}
                className="flex items-center gap-2 w-full px-3 py-2 rounded-lg border text-xs font-bold"
              >
                {globalVisibility === "private" ? <><EyeOff className="w-3.5 h-3.5" /> Privé</> : <><Eye className="w-3.5 h-3.5" /> Public</>}
              </button>
            </div>
            <button onClick={applyGlobalToAll} className="px-4 py-2 text-xs font-bold bg-slate-100 rounded-lg hover:bg-slate-200 ml-auto">
              APPLIQUER À TOUS
            </button>
          </div>
        )}

        {/* TABLE */}
        {rows.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-2xl overflow-visible shadow-sm">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase">
                  <th className="px-4 py-3 text-left">Fichier</th>
                  <th className="px-4 py-3 text-left w-64">Catégorie</th>
                  <th className="px-4 py-3 text-left w-52">Tags</th>
                  <th className="px-4 py-3 text-center w-28">Visibilité</th>
                  <th className="px-4 py-3 text-center w-16">Statut</th>
                  <th className="px-4 py-3 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {rows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 overflow-hidden">
                        {getFileIcon(row.file.name)}
                        <div className="truncate">
                          <p className="text-xs font-bold text-slate-800 truncate">{row.file.name}</p>
                          <p className="text-[10px] text-slate-400">{fmtSize(row.file.size)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <CategorySelect value={row.categoryId} onChange={id => updateRow(row.id, { categoryId: id })} categories={categories} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="relative">
                        <Tag className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-300" />
                        <input
                          type="text"
                          placeholder="tags..."
                          value={row.tags}
                          onChange={e => updateRow(row.id, { tags: e.target.value })}
                          className="w-full text-xs pl-7 pr-2 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400 bg-slate-50"
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => updateRow(row.id, { visibility: row.visibility === "private" ? "public" : "private" })}
                        className={cn("inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-bold border transition-all", row.visibility === "private" ? "border-slate-200 text-slate-500" : "border-blue-200 bg-blue-50 text-blue-600")}
                      >
                        {row.visibility === "private" ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        {row.visibility === "private" ? "PRIVÉ" : "PUBLIC"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {row.status === "idle" && <div className="w-2 h-2 rounded-full bg-slate-200 mx-auto" />}
                      {row.status === "uploading" && <Loader2 className="w-4 h-4 animate-spin text-blue-500 mx-auto" />}
                      {row.status === "success" && <CheckCircle2 className="w-4 h-4 text-emerald-500 mx-auto" />}
                      {row.status === "error" && <AlertCircle className="w-4 h-4 text-red-500 mx-auto" />}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => removeRow(row.id)} className="p-1 hover:text-red-500 text-slate-300">
                        <X className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* FOOTER ACTIONS */}
        <div className="flex justify-between items-center">
          {rows.length > 0 && (
            <button onClick={() => setRows([])} className="text-xs font-bold text-slate-400 hover:text-red-500 flex items-center gap-1">
              <Trash2 className="w-3.5 h-3.5" /> VIDER LA LISTE
            </button>
          )}
          
          {rows.some(r => r.status === "idle") && (
            <button
              onClick={handleUpload}
              disabled={uploading}
              className="px-10 py-3 bg-slate-900 text-white rounded-xl font-bold text-sm hover:bg-slate-800 disabled:bg-slate-300 transition-all shadow-lg"
            >
              {uploading ? "ENVOI EN COURS..." : `ENVOYER ${rows.filter(r => r.status === "idle").length} FICHIERS`}
            </button>
          )}
        </div>

        {allDone && (
          <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-8 text-center animate-in fade-in slide-in-from-bottom-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
            <h2 className="text-lg font-black text-slate-900 uppercase">Terminé !</h2>
            <p className="text-sm text-slate-600 mb-6">Tous vos documents ont été traités avec succès.</p>
            <div className="flex gap-4 justify-center">
              <button onClick={() => setRows([])} className="px-6 py-2 bg-white border border-emerald-200 rounded-xl text-xs font-bold text-emerald-700">NOUVEL UPLOAD</button>
              <button onClick={() => navigate(-1)} className="px-6 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold">RETOUR</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}