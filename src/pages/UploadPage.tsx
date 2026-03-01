import { useState, useRef, useCallback, useEffect } from "react";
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
  description: string;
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

/* ─── CATEGORY SELECT ─────────────────────────────────────── */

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
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const selected = categories.find(c => c.id === value);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className={cn(
          "flex items-center justify-between w-full px-3 py-2 text-xs rounded-lg border transition-all",
          value
            ? "border-slate-300 bg-white text-slate-800 font-medium"
            : "border-dashed border-slate-300 bg-slate-50 text-slate-400"
        )}
      >
        <span className="truncate max-w-[140px]">
          {selected ? selected.name : "Choisir un dossier…"}
        </span>
        <ChevronDown className="w-3 h-3 ml-1 shrink-0 text-slate-400" />
      </button>

      {open && (
        <div className="absolute z-50 top-full mt-1 w-56 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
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
                  <span
                    className={cn("w-2 h-2 rounded-full shrink-0", cat.color || "bg-slate-400")}
                  />
                  {cat.name}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/* ─── MAIN PAGE ───────────────────────────────────────────── */

export default function UploadPage() {
  const navigate = useNavigate();
  const dropRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [rows, setRows] = useState<FileRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [allDone, setAllDone] = useState(false);

  // Champs globaux applicables à tous
  const [globalCategoryId, setGlobalCategoryId] = useState("");
  const [globalVisibility, setGlobalVisibility] = useState<"private" | "public">("private");

  useEffect(() => {
    CategoryService.getAll().then(setCategories).catch(() => {});
  }, []);

  /* ── Ajouter des fichiers ────────────────────────────────── */

  const addFiles = useCallback((files: FileList | File[]) => {
    const newRows: FileRow[] = Array.from(files).map(file => ({
      id: uid(),
      file,
      categoryId: globalCategoryId,
      description: "",
      tags: "",
      visibility: globalVisibility,
      status: "idle",
    }));
    setRows(prev => [...prev, ...newRows]);
    setAllDone(false);
  }, [globalCategoryId, globalVisibility]);

  /* ── Drag & Drop ────────────────────────────────────────── */

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  }, [addFiles]);

  /* ── Modifier une ligne ─────────────────────────────────── */

  const updateRow = (id: string, patch: Partial<FileRow>) =>
    setRows(prev => prev.map(r => r.id === id ? { ...r, ...patch } : r));

  const removeRow = (id: string) =>
    setRows(prev => prev.filter(r => r.id !== id));

  /* ── Appliquer global à tous ────────────────────────────── */

  const applyGlobalToAll = () => {
    setRows(prev => prev.map(r => ({
      ...r,
      categoryId: globalCategoryId || r.categoryId,
      visibility: globalVisibility,
    })));
    toast.success("Paramètres appliqués à tous les fichiers");
  };

  /* ── Upload ─────────────────────────────────────────────── */

  const handleUpload = async () => {
    const missing = rows.filter(r => !r.categoryId && r.status === "idle");
    if (missing.length > 0) {
      toast.error(`${missing.length} fichier(s) sans catégorie`);
      return;
    }

    const toUpload = rows.filter(r => r.status === "idle");
    if (!toUpload.length) return;

    setUploading(true);

    // Marquer tous en "uploading"
    toUpload.forEach(r => updateRow(r.id, { status: "uploading" }));

    try {
      const filesMetadata: FileMeta[] = toUpload.map(r => ({
        filename: r.file.name,
        categoryId: r.categoryId,
        description: r.description || undefined,
        tags: r.tags || undefined,
        visibility: r.visibility,
      }));

      await documentService.uploadMultiCategory({
        files: toUpload.map(r => r.file),
        filesMetadata,
      });

      toUpload.forEach(r => updateRow(r.id, { status: "success" }));
      setAllDone(rows.every(r => r.status === "success" || toUpload.some(u => u.id === r.id)));
      toast.success(`${toUpload.length} document(s) uploadé(s) avec succès`);
    } catch (err: any) {
      toUpload.forEach(r => updateRow(r.id, { status: "error", error: err.message }));
      toast.error(err.message || "Erreur lors de l'upload");
    } finally {
      setUploading(false);
    }
  };

  const pendingCount = rows.filter(r => r.status === "idle").length;
  const successCount = rows.filter(r => r.status === "success").length;
  const errorCount = rows.filter(r => r.status === "error").length;

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 md:px-10">

      {/* ── HEADER ── */}
      <div className="max-w-5xl mx-auto mb-8">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-xs font-bold uppercase text-slate-400 hover:text-slate-800 transition-colors mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Retour
        </button>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black uppercase tracking-tight text-slate-900">
              Upload de documents
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Ajoutez vos fichiers et configurez chacun individuellement
            </p>
          </div>

          {rows.length > 0 && !allDone && (
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="font-bold text-slate-700">{rows.length}</span> fichier(s)
              {errorCount > 0 && (
                <span className="text-red-500 font-bold">· {errorCount} erreur(s)</span>
              )}
              {successCount > 0 && (
                <span className="text-emerald-500 font-bold">· {successCount} envoyé(s)</span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="max-w-5xl mx-auto space-y-5">

        {/* ── ZONE DE DROP ── */}
        <div
          ref={dropRef}
          onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={cn(
            "relative flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed cursor-pointer transition-all py-12",
            isDragging
              ? "border-slate-900 bg-slate-900/5 scale-[1.01]"
              : "border-slate-300 bg-white hover:border-slate-400 hover:bg-slate-50"
          )}
        >
          <div className={cn(
            "p-4 rounded-2xl transition-all",
            isDragging ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-400"
          )}>
            <Upload className="w-6 h-6" />
          </div>
          <div className="text-center">
            <p className="font-bold text-slate-700 text-sm">
              {isDragging ? "Déposez ici" : "Glissez vos fichiers ou cliquez pour parcourir"}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              PDF, Word, Excel, images, vidéos — taille max 50 MB par fichier
            </p>
          </div>
          <input
            ref={inputRef}
            type="file"
            multiple
            className="hidden"
            onChange={e => e.target.files && addFiles(e.target.files)}
          />
        </div>

        {/* ── PARAMÈTRES GLOBAUX ── */}
        {rows.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-4 items-end shadow-sm">
            <div className="flex-1">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2">
                Appliquer à tous
              </p>
              <div className="flex gap-3 flex-wrap">
                <div className="w-56">
                  <CategorySelect
                    value={globalCategoryId}
                    onChange={setGlobalCategoryId}
                    categories={categories}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setGlobalVisibility(v => v === "private" ? "public" : "private")}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-bold transition-all",
                    globalVisibility === "private"
                      ? "border-slate-300 text-slate-600 bg-white"
                      : "border-blue-300 text-blue-600 bg-blue-50"
                  )}
                >
                  {globalVisibility === "private"
                    ? <><EyeOff className="w-3.5 h-3.5" /> Privé</>
                    : <><Eye className="w-3.5 h-3.5" /> Public</>
                  }
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={applyGlobalToAll}
              className="px-4 py-2 text-xs font-bold uppercase tracking-wide rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all whitespace-nowrap"
            >
              Appliquer à tous
            </button>
          </div>
        )}

        {/* ── TABLEAU DES FICHIERS ── */}
        {rows.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  <th className="px-4 py-3 text-left">Fichier</th>
                  <th className="px-4 py-3 text-left w-52">Catégorie</th>
                  <th className="px-4 py-3 text-left w-48">Description</th>
                  <th className="px-4 py-3 text-left w-40">Tags</th>
                  <th className="px-4 py-3 text-center w-24">Visibilité</th>
                  <th className="px-4 py-3 text-center w-16">Statut</th>
                  <th className="px-4 py-3 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    className={cn(
                      "transition-colors",
                      row.status === "success" && "bg-emerald-50/40",
                      row.status === "error" && "bg-red-50/40",
                      row.status === "uploading" && "opacity-60",
                    )}
                  >
                    {/* Fichier */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 min-w-0">
                        {getFileIcon(row.file.name)}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate max-w-[180px]">
                            {row.file.name}
                          </p>
                          <p className="text-[10px] text-slate-400">{fmtSize(row.file.size)}</p>
                        </div>
                      </div>
                    </td>

                    {/* Catégorie */}
                    <td className="px-4 py-3">
                      <CategorySelect
                        value={row.categoryId}
                        onChange={id => updateRow(row.id, { categoryId: id })}
                        categories={categories}
                      />
                      {!row.categoryId && row.status === "idle" && (
                        <p className="text-[9px] text-red-400 mt-1 font-bold">Obligatoire</p>
                      )}
                    </td>

                    {/* Description */}
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        placeholder="Description…"
                        value={row.description}
                        onChange={e => updateRow(row.id, { description: e.target.value })}
                        disabled={row.status !== "idle"}
                        className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:border-slate-400 transition-colors placeholder:text-slate-300 disabled:opacity-50"
                      />
                    </td>

                    {/* Tags */}
                    <td className="px-4 py-3">
                      <div className="relative">
                        <Tag className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-300" />
                        <input
                          type="text"
                          placeholder="tag1, tag2…"
                          value={row.tags}
                          onChange={e => updateRow(row.id, { tags: e.target.value })}
                          disabled={row.status !== "idle"}
                          className="w-full text-xs pl-7 pr-3 py-2 border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:border-slate-400 transition-colors placeholder:text-slate-300 disabled:opacity-50"
                        />
                      </div>
                    </td>

                    {/* Visibilité */}
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => updateRow(row.id, {
                          visibility: row.visibility === "private" ? "public" : "private"
                        })}
                        disabled={row.status !== "idle"}
                        className={cn(
                          "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold border transition-all disabled:opacity-50",
                          row.visibility === "private"
                            ? "border-slate-200 bg-slate-50 text-slate-500"
                            : "border-blue-200 bg-blue-50 text-blue-600"
                        )}
                      >
                        {row.visibility === "private"
                          ? <><EyeOff className="w-3 h-3" /> Privé</>
                          : <><Eye className="w-3 h-3" /> Public</>
                        }
                      </button>
                    </td>

                    {/* Statut */}
                    <td className="px-4 py-3 text-center">
                      {row.status === "idle" && (
                        <span className="w-2 h-2 rounded-full bg-slate-300 inline-block" />
                      )}
                      {row.status === "uploading" && (
                        <Loader2 className="w-4 h-4 animate-spin text-slate-400 inline" />
                      )}
                      {row.status === "success" && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 inline" />
                      )}
                      {row.status === "error" && (
                        <span title={row.error}>
                          <AlertCircle className="w-4 h-4 text-red-500 inline" />
                        </span>
                      )}
                    </td>

                    {/* Supprimer */}
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => removeRow(row.id)}
                        disabled={row.status === "uploading"}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-slate-300 hover:text-red-500 transition-colors disabled:opacity-30"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Footer table */}
            <div className="border-t border-slate-100 bg-slate-50/50 px-4 py-3 flex items-center justify-between">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-slate-700 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Ajouter des fichiers
              </button>
              <button
                type="button"
                onClick={() => setRows(prev => prev.filter(r => r.status !== "success"))}
                className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-red-500 transition-colors"
              >
                <Trash2 className="w-3 h-3" /> Vider les envoyés
              </button>
            </div>
          </div>
        )}

        {/* ── BOUTON UPLOAD ── */}
        {pendingCount > 0 && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleUpload}
              disabled={uploading || pendingCount === 0}
              className={cn(
                "flex items-center gap-2 px-8 py-3 rounded-xl font-bold text-sm uppercase tracking-wide transition-all shadow-md",
                uploading
                  ? "bg-slate-300 text-slate-500 cursor-not-allowed"
                  : "bg-slate-900 text-white hover:bg-slate-700 active:scale-95"
              )}
            >
              {uploading ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Envoi en cours…</>
              ) : (
                <><Upload className="w-4 h-4" /> Envoyer {pendingCount} fichier{pendingCount > 1 ? "s" : ""}</>
              )}
            </button>
          </div>
        )}

        {/* ── SUCCÈS FINAL ── */}
        {allDone && rows.length > 0 && rows.every(r => r.status === "success") && (
          <div className="flex flex-col items-center gap-4 py-10 bg-white rounded-2xl border border-emerald-200">
            <div className="p-4 rounded-2xl bg-emerald-50">
              <CheckCircle2 className="w-10 h-10 text-emerald-500" />
            </div>
            <div className="text-center">
              <p className="font-black text-slate-900 text-lg">Tous les fichiers ont été envoyés !</p>
              <p className="text-sm text-slate-400 mt-1">{rows.length} document(s) ajouté(s) avec succès</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setRows([])}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors"
              >
                Nouvel upload
              </button>
              <button
                onClick={() => navigate(-1)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-700 transition-colors"
              >
                Retour aux documents
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}