import React, { useEffect, useState } from "react";
import { subscriptionsService } from "../services/subscriptions.service";
import { Company } from "../types/company";
import { 
  RefreshCw, Ban, CheckCircle, AlertCircle, 
  Search, Calendar, Building2, ShieldCheck, Loader2 
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";

// --- Composant Modal ---
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  type: 'info' | 'danger';
  loading?: boolean;
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, onConfirm, title, message, type, loading }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 text-left">
      <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-2xl border border-gray-100">
        <h3 className="text-xl font-bold mb-2 flex items-center gap-2">
          {type === 'danger' ? <AlertCircle className="text-red-500" /> : <ShieldCheck className="text-blue-500" />}
          {title}
        </h3>
        <p className="text-gray-600 mb-6">{message}</p>
        <div className="flex justify-end gap-3">
          <button 
            disabled={loading}
            onClick={onClose} 
            className="px-4 py-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
          >
            Annuler
          </button>
          <button 
            disabled={loading}
            onClick={onConfirm} 
            className={`px-4 py-2 text-white rounded-lg flex items-center gap-2 transition-transform active:scale-95 ${
              type === 'danger' ? 'bg-red-500 hover:bg-red-600' : 'bg-blue-600 hover:bg-blue-700'
            } disabled:opacity-70`}
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Confirmer
          </button>
        </div>
      </div>
    </div>
  );
};

const SubscriptionsPage: React.FC = () => {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  
  const [modalConfig, setModalConfig] = useState<{
    isOpen: boolean;
    type: 'info' | 'danger';
    title: string;
    message: string;
    action: () => Promise<void>;
  }>({ 
    isOpen: false, 
    type: 'info', 
    title: '', 
    message: '', 
    action: async () => {} 
  });

  useEffect(() => {
    fetchCompanies();
  }, []);

  const fetchCompanies = async () => {
    try {
      setLoading(true);
      const data = await subscriptionsService.getCompanies();
      setCompanies(data);
    } catch (err: any) {
      toast.error("Erreur lors du chargement");
    } finally {
      setLoading(false);
    }
  };

  const handleRenew = (companyId: string) => {
    setModalConfig({
      isOpen: true,
      type: 'info',
      title: "Renouveler l'abonnement",
      message: "Confirmez-vous le renouvellement de l'abonnement pour une période supplémentaire ?",
      action: async () => {
        setIsSubmitting(true);
        try {
          const updated = await subscriptionsService.renewSubscription(companyId);
          setCompanies(prev => prev.map(c => c.id === updated.id ? updated : c));
          toast.success("Abonnement renouvelé !");
          setModalConfig(prev => ({ ...prev, isOpen: false }));
        } catch (err: any) {
          toast.error(err.message || "Erreur lors du renouvellement");
        } finally {
          setIsSubmitting(false);
        }
      }
    });
  };

  const handleToggleActivation = (company: Company) => {
    const isBlocking = company.isActive;
    setModalConfig({
      isOpen: true,
      type: isBlocking ? 'danger' : 'info',
      title: isBlocking ? "Bloquer l'accès" : "Réactiver l'accès",
      message: `Voulez-vous modifier l'accès pour l'entreprise ${company.name} ?`,
      action: async () => {
        setIsSubmitting(true);
        try {
          const updated = isBlocking 
            ? await subscriptionsService.blockSubscription(company.id)
            : await subscriptionsService.reactivateSubscription(company.id);
          
          setCompanies(prev => prev.map(c => c.id === updated.id ? updated : c));
          toast.success(isBlocking ? "Accès bloqué" : "Accès réactivé");
          setModalConfig(prev => ({ ...prev, isOpen: false }));
        } catch (err: any) {
          toast.error("Erreur de modification");
        } finally {
          setIsSubmitting(false);
        }
      }
    });
  };

  const filteredCompanies = companies.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50/50 p-4 md:p-8">
      <Toaster position="top-right" />
      
      <Modal 
        isOpen={modalConfig.isOpen}
        title={modalConfig.title}
        message={modalConfig.message}
        type={modalConfig.type}
        loading={isSubmitting}
        onClose={() => setModalConfig({ ...modalConfig, isOpen: false })}
        onConfirm={modalConfig.action}
      />

      <div className="max-w-7xl mx-auto mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900">Gestion Abonnements</h1>
          <p className="text-gray-500">Suivi des périodes de validité et des plans entreprises.</p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input 
            type="text"
            placeholder="Rechercher une entreprise..."
            className="pl-10 pr-4 py-2 border border-gray-200 rounded-xl bg-white w-full md:w-80 outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="max-w-7xl mx-auto">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400 gap-3">
            <RefreshCw className="w-10 h-10 animate-spin text-blue-500" />
            <p>Chargement des abonnements...</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Entreprise</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Plan</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Période (Début - Fin)</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Statut</th>
                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredCompanies.map((company) => (
                    <tr key={company.id} className="hover:bg-blue-50/20 transition-colors group">
                      <td className="px-6 py-4 font-bold text-gray-800">{company.name}</td>
                      <td className="px-6 py-4">
                        <span className="px-3 py-1 bg-purple-50 text-purple-700 border border-purple-100 rounded-full text-xs font-medium">
                          {company.plan.name}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3 text-sm">
                          <div className="bg-gray-100 p-2 rounded-lg text-gray-500">
                            <Calendar className="w-4 h-4" />
                          </div>
                          <div className="flex flex-col">
                            <span className="text-gray-700">Du <span className="font-medium">{company.subscriptionStart ? new Date(company.subscriptionStart).toLocaleDateString() : "-"}</span></span>
                            <span className="text-gray-400 text-xs italic">Au {company.subscriptionEnd ? new Date(company.subscriptionEnd).toLocaleDateString() : "Illimité"}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {company.isActive ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-100 text-green-700 text-xs font-bold">
                            <CheckCircle className="w-3.5 h-3.5" /> Actif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 text-red-700 text-xs font-bold">
                            <Ban className="w-3.5 h-3.5" /> Bloqué
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all transform translate-x-2 group-hover:translate-x-0">
                          <button 
                            onClick={() => handleRenew(company.id)} 
                            title="Renouveler"
                            className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                          >
                            <RefreshCw className="w-5 h-5" />
                          </button>
                          <button 
                            onClick={() => handleToggleActivation(company)} 
                            title={company.isActive ? "Bloquer" : "Réactiver"}
                            className={`p-2 rounded-lg transition-colors ${company.isActive ? "text-red-500 hover:bg-red-50" : "text-green-600 hover:bg-green-50"}`}
                          >
                            {company.isActive ? <Ban className="w-5 h-5" /> : <CheckCircle className="w-5 h-5" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredCompanies.length === 0 && (
                <div className="p-12 text-center text-gray-400 italic">
                  <Building2 className="w-12 h-12 mx-auto mb-2 opacity-20" />
                  Aucune entreprise trouvée
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SubscriptionsPage;