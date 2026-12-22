import React, { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { subscriptionsService } from "../services/subscriptions.service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { 
  History, ArrowUpCircle, RefreshCcw, Ban, CheckCircle2, 
  ArrowDownCircle, Loader2, Download 
} from "lucide-react";
import { toast } from "sonner"; // Ou ta bibliothèque de notifications habituelle

/** Entrée d'historique d'abonnement renvoyée par GET /subscriptions/history. */
interface SubscriptionHistoryEntry {
  id: string;
  action: string;
  amountPaid?: number | string | null;
  currency?: string;
  createdAt: string;
  endDate?: string | null;
  company?: { name?: string } | null;
  plan?: { name?: string; currency?: string } | null;
}

const actionConfig: Record<string, { icon: ReactNode; color: string }> = {
  CREATED: { icon: <CheckCircle2 className="w-4 h-4" />, color: "text-green-600 bg-green-50" },
  UPGRADED: { icon: <ArrowUpCircle className="w-4 h-4" />, color: "text-blue-600 bg-blue-50" },
  DOWNGRADED: { icon: <ArrowDownCircle className="w-4 h-4" />, color: "text-orange-600 bg-orange-50" },
  RENEWED: { icon: <RefreshCcw className="w-4 h-4" />, color: "text-purple-600 bg-purple-50" },
  BLOCKED: { icon: <Ban className="w-4 h-4" />, color: "text-red-600 bg-red-50" },
  REACTIVATED: { icon: <CheckCircle2 className="w-4 h-4" />, color: "text-emerald-600 bg-emerald-50" },
};

const SubscriptionHistoryPage = () => {
  const [history, setHistory] = useState<SubscriptionHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const data = await subscriptionsService.getHistory();
      setHistory(data);
    } catch (error) {
      console.error("Erreur historique:", error);
      toast.error("Impossible de charger l'historique");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (id: string) => {
    setDownloadingId(id);
    try {
      await subscriptionsService.downloadReceipt(id);
      toast.success("Reçu téléchargé");
    } catch (error) {
      toast.error("Erreur lors du téléchargement");
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <History className="w-6 h-6 text-slate-700" />
          <h1 className="text-2xl font-bold text-slate-800">Historique des Abonnements</h1>
        </div>
        <button 
          onClick={fetchHistory}
          className="p-2 hover:bg-slate-100 rounded-full transition-colors"
          title="Actualiser"
        >
          <RefreshCcw className={`w-5 h-5 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <Card className="shadow-sm border-slate-200 overflow-hidden">
        <CardHeader className="bg-slate-50/50 border-b border-slate-100">
          <CardTitle className="text-sm font-medium text-slate-500">
            Journal complet des transactions et modifications de plans
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50/80">
              <TableRow>
                <TableHead className="w-[180px]">Date</TableHead>
                <TableHead>Entreprise</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Montant</TableHead>
                <TableHead>Expire le</TableHead>
                <TableHead className="text-right">Reçu</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-20">
                    <div className="flex flex-col items-center gap-2 text-slate-400">
                      <Loader2 className="w-8 h-8 animate-spin" />
                      <p>Chargement de l'historique...</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : history.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-20 text-slate-400 italic">
                    Aucun historique trouvé.
                  </TableCell>
                </TableRow>
              ) : (
                history.map((sub) => {
                  const config = actionConfig[sub.action] || { icon: null, color: "" };
                  return (
                    <TableRow key={sub.id} className="hover:bg-slate-50/50 transition-colors">
                      <TableCell className="text-xs text-slate-600 font-medium">
                        {format(new Date(sub.createdAt), "dd MMM yyyy 'à' HH:mm", { locale: fr })}
                      </TableCell>
                      <TableCell className="font-bold text-slate-900">
                        {sub.company?.name || "N/A"}
                      </TableCell>
                      <TableCell>
                        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${config.color}`}>
                          {config.icon}
                          {sub.action}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-medium">
                          {sub.plan?.name || "Plan inconnu"}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono font-bold text-slate-700">
                        {sub.amountPaid != null ? (
                          `${Number(sub.amountPaid).toFixed(2)} ${sub.currency || sub.plan?.currency || 'USD'}`
                        ) : (
                          "0.00 USD"
                        )}
                      </TableCell>
                      <TableCell className="text-xs">
                        {sub.endDate ? (
                          <span className="text-slate-600">{format(new Date(sub.endDate), "dd/MM/yyyy")}</span>
                        ) : (
                          <span className="text-emerald-600 font-medium uppercase text-[10px]">Illimité</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <button
                          onClick={() => handleDownload(sub.id)}
                          disabled={downloadingId === sub.id}
                          className="p-2 hover:bg-blue-50 text-slate-400 hover:text-blue-600 rounded-lg transition-all disabled:opacity-50"
                          title="Télécharger le reçu"
                        >
                          {downloadingId === sub.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Download className="w-4 h-4" />
                          )}
                        </button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default SubscriptionHistoryPage;