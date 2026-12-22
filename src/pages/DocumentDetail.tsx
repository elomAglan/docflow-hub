import { useEffect, useState, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Clock, Download, FileText, Loader2, Trash2, User } from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getErrorMessage, saveBlob } from "@/lib/api";
import { formatBytes } from "@/lib/format";
import { documentService, type Document } from "@/services/document.service";
import { AuditService, type AuditLog } from "@/services/audit.service";

const dateTime = (value?: string) =>
  value
    ? new Date(value).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" })
    : "—";

export default function DocumentDetail() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [document, setDocument] = useState<Document | null>(null);
  const [history, setHistory] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    Promise.allSettled([documentService.getById(id), AuditService.getByDocument(id, 1, 20)]).then(
      ([doc, audit]) => {
        if (cancelled) return;
        setDocument(doc.status === "fulfilled" ? doc.value : null);
        setHistory(audit.status === "fulfilled" ? audit.value.data : []);
        setLoading(false);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleDownload = async () => {
    if (!document) return;
    setBusy(true);
    try {
      saveBlob(await documentService.downloadFile(document.id), document.originalName || "document");
    } catch (err) {
      toast.error(getErrorMessage(err, "Téléchargement impossible"));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!document) return;
    setBusy(true);
    try {
      await documentService.delete(document.id);
      toast.success("Document placé dans la corbeille");
      navigate("/documents");
    } catch (err) {
      toast.error(getErrorMessage(err, "Suppression impossible"));
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-muted-foreground" role="status">
        <Loader2 className="h-6 w-6 animate-spin" aria-hidden />
        <span className="sr-only">Chargement du document…</span>
      </div>
    );
  }

  if (!document) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-12 text-center">
            <FileText className="mx-auto mb-4 h-12 w-12 text-muted-foreground" aria-hidden />
            <h3 className="mb-2 text-lg font-semibold">Document introuvable</h3>
            <p className="mb-4 text-sm text-muted-foreground">Il a peut-être été supprimé, ou vous n'y avez pas accès.</p>
            <Button onClick={() => navigate("/documents")}>Retour aux documents</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const title = document.originalName || "Document sans nom";

  return (
    <div className="space-y-6 p-6">
      <PageHeader
        title={title}
        description={document.description || "Détails du document"}
        actions={
          <>
            <Button variant="outline" onClick={() => navigate("/documents")}>
              ← Retour
            </Button>
            <Button variant="outline" className="gap-2" onClick={handleDownload} disabled={busy}>
              <Download className="h-4 w-4" aria-hidden />
              Télécharger
            </Button>
            <Button variant="destructive" className="gap-2" onClick={handleDelete} disabled={busy}>
              <Trash2 className="h-4 w-4" aria-hidden />
              Supprimer
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="shadow-card lg:col-span-2">
          <CardHeader>
            <CardTitle>Informations</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Info label="Type">{(document.mime || document.type || "—").toUpperCase()}</Info>
            <Info label="Taille">{document.size ? formatBytes(document.size) : "—"}</Info>
            <Info label="Catégorie">{document.category?.name || "Non classé"}</Info>
            <Info label="Département">{document.department?.name || "—"}</Info>
            <Info label="Visibilité">{document.visibility === "private" ? "Privé" : "Public"}</Info>
            <Info label="Créé le">{dateTime(document.createdAt)}</Info>
            <Info label="Modifié le">{dateTime(document.updatedAt)}</Info>
            <Info label="Propriétaire">
              <span className="flex items-center gap-2">
                <User className="h-4 w-4 text-primary" aria-hidden />
                {document.owner?.name || "—"}
              </span>
            </Info>
            {document.tags?.length ? (
              <div className="sm:col-span-2">
                <p className="text-sm font-medium text-muted-foreground">Tags</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {document.tags.map((tag) => (
                    <span key={tag} className="rounded-md bg-primary/10 px-2 py-1 text-xs text-primary">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Historique</CardTitle>
          </CardHeader>
          <CardContent>
            {history.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucune activité enregistrée.</p>
            ) : (
              <ol className="space-y-4">
                {history.map((event) => (
                  <li key={event.id} className="flex gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
                      <Clock className="h-4 w-4 text-primary" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{event.userName}</p>
                      <p className="text-sm text-muted-foreground">{event.action}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{dateTime(event.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <div className="mt-1 text-sm">{children}</div>
    </div>
  );
}
