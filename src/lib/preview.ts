import DOMPurify from "dompurify";

/** Formats convertis en HTML pour l'aperçu (les autres sont affichés tels quels via une URL blob). */
const WORD_EXTENSIONS = ["doc", "docx"];
const SHEET_EXTENSIONS = ["xls", "xlsx", "csv"];

export type PreviewKind = "word" | "sheet" | "file";

export function fileExtension(filename: string | null | undefined): string {
  const name = filename ?? "";
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
}

export function previewKind(filename: string | null | undefined): PreviewKind {
  const ext = fileExtension(filename);
  if (WORD_EXTENSIONS.includes(ext)) return "word";
  if (SHEET_EXTENSIONS.includes(ext)) return "sheet";
  return "file";
}

/**
 * Nettoie du HTML issu d'un document téléversé avant de l'afficher :
 * supprime scripts, gestionnaires d'événements (onerror…), iframes, formulaires et URLs javascript:.
 * Indispensable : un document piégé pourrait sinon exécuter du code chez ceux qui l'ouvrent.
 */
export function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ["style", "form", "input", "button", "iframe", "object", "embed"],
    FORBID_ATTR: ["style"],
  });
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function wordToHtml(blob: Blob): Promise<string> {
  const { convertToHtml } = await import("mammoth");
  const { value } = await convertToHtml({ arrayBuffer: await blob.arrayBuffer() });
  return value;
}

async function sheetToHtml(blob: Blob): Promise<string> {
  const XLSX = await import("xlsx");
  const workbook = XLSX.read(await blob.arrayBuffer(), { type: "array" });
  const sections = workbook.SheetNames.map(
    (name) => `
      <section class="mb-6">
        <h3 class="mb-3 text-lg font-semibold text-slate-800">${escapeHtml(name)}</h3>
        <div class="overflow-x-auto">${XLSX.utils.sheet_to_html(workbook.Sheets[name])}</div>
      </section>`,
  );
  return `<div class="space-y-6">${sections.join('<hr class="my-6 border-slate-200" />')}</div>`;
}

/**
 * Convertit un document Word ou tableur en HTML **nettoyé**, prêt pour `dangerouslySetInnerHTML`.
 * Renvoie `null` pour les autres formats (PDF, images…), à afficher via `URL.createObjectURL`.
 */
export async function documentToSafeHtml(blob: Blob, filename: string | null | undefined): Promise<string | null> {
  const kind = previewKind(filename);
  if (kind === "word") return sanitizeHtml(await wordToHtml(blob));
  if (kind === "sheet") return sanitizeHtml(await sheetToHtml(blob));
  return null;
}

const IMAGE_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
};

/** Type d'aperçu intégré possible : image (balise img) ou PDF (iframe). */
export function inlineKind(filename: string | null | undefined): "image" | "pdf" | null {
  const ext = fileExtension(filename);
  if (ext === "pdf") return "pdf";
  if (ext in IMAGE_TYPES) return "image";
  return null;
}

/**
 * URL blob pour l'aperçu intégré, avec un type MIME **imposé** (PDF ou image).
 * Un fichier HTML ou SVG ouvert dans un iframe sous une URL blob s'exécuterait avec les droits
 * de l'application : les autres formats ne sont donc jamais affichés en ligne (`null`).
 * Les images (SVG compris) doivent être affichées dans une balise `<img>`, qui n'exécute pas de script.
 */
export function inlineObjectUrl(blob: Blob, filename: string | null | undefined): string | null {
  const kind = inlineKind(filename);
  if (!kind) return null;
  const type = kind === "pdf" ? "application/pdf" : IMAGE_TYPES[fileExtension(filename)];
  return URL.createObjectURL(new Blob([blob], { type }));
}
