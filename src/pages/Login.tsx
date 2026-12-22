import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Mail, Lock, AlertCircle, CheckCircle, X, Zap, ShieldCheck } from "lucide-react";
import { Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { authService } from "@/services/authService";
import { getErrorMessage } from "@/lib/api";
import { getToken } from "@/lib/session";
import { safeRedirectPath } from "@/lib/navigation";

import { motion, AnimatePresence } from "framer-motion";

export default function Login({ onLogin }: { onLogin?: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [alerts, setAlerts] = useState<{ id: number; type: string; message: string }[]>([]);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const redirectTo = safeRedirectPath((location.state as { from?: unknown } | null)?.from);
  const expiredShown = useRef(false);

  const addAlert = (type: string, message: string) => {
    const id = Date.now();
    setAlerts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => setAlerts((prev) => prev.filter((a) => a.id !== id)), 5000);
  };

  useEffect(() => {
    if (searchParams.get("expired") && !expiredShown.current) {
      expiredShown.current = true;
      addAlert("warning", "Votre session a expiré. Reconnectez-vous.");
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return addAlert("warning", "Champs requis.");
    setLoading(true);
    try {
      await authService.login({ email, password });
      addAlert("success", "Connexion réussie !");
      setTimeout(() => { onLogin?.(); navigate(redirectTo, { replace: true }); }, 800);
    } catch (err) {
      addAlert("error", getErrorMessage(err, "Erreur d'authentification"));
    } finally { setLoading(false); }
  };

  if (getToken() && !loading && alerts.length === 0) return <Navigate to={redirectTo} replace />;

  return (
    <div className="flex h-screen w-full bg-white overflow-hidden">
      {/* --- SECTION GAUCHE (BLANCHE) --- */}
      <div className="w-full lg:w-[40%] flex flex-col h-full bg-white relative">
        
        {/* Alertes flottantes */}
        <div className="absolute top-6 left-6 right-6 z-50 space-y-2">
          <AnimatePresence>
            {alerts.map((alert) => (
              <motion.div
                key={alert.id}
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className={`flex items-center justify-between p-4 rounded-xl shadow-xl border ${
                  alert.type === "success" ? "bg-emerald-500 border-emerald-600 text-white" : "bg-rose-500 border-rose-600 text-white"
                }`}
              >
                <div className="flex items-center gap-3">
                  {alert.type === "success" ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                  <span className="text-sm font-bold">{alert.message}</span>
                </div>
                <X className="w-4 h-4 cursor-pointer" onClick={() => setAlerts([])} />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Contenu Formulaire */}
        <div className="flex-1 flex flex-col justify-center px-8 sm:px-16 xl:px-24">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full max-w-sm mx-auto">
            <div className="mb-10">
              <img src="/paper.png" alt="DocFlow Logo" className="w-12 h-12 mb-6 object-contain" />
              <h2 className="text-4xl font-black text-slate-900 tracking-tight">Connexion</h2>
              <p className="text-slate-500 mt-2 font-medium">Heureux de vous revoir sur DocFlow.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 ml-1">Email</label>
                  <div className="relative group">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-blue-600 transition-colors" />
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-12 h-14 bg-slate-50 border-slate-100 rounded-2xl focus:bg-white focus:ring-4 focus:ring-blue-50 transition-all border-none"
                      placeholder="votre@email.com"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center ml-1">
                    <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Mot de passe</label>
                  </div>
                  <div className="relative group">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-blue-600 transition-colors" />
                    <Input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-12 h-14 bg-slate-50 border-slate-100 rounded-2xl focus:bg-white focus:ring-4 focus:ring-blue-50 transition-all border-none"
                      placeholder="••••••••"
                    />
                  </div>
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-14 bg-slate-900 hover:bg-blue-600 text-white font-bold rounded-2xl shadow-2xl transition-all active:scale-95 text-md"
              >
                {loading ? "Chargement..." : "Accéder au dashboard"}
              </Button>
            </form>

            <div className="mt-12 pt-8 border-t border-slate-100 text-center">
              <p className="text-slate-400 text-xs">
                Besoin d'un accès ? <span className="text-blue-600 font-bold cursor-pointer">Contactez votre admin</span>
              </p>
            </div>
          </motion.div>
        </div>
      </div>

      {/* --- SECTION DROITE (DÉGRADÉ BLEU -> NOIR) --- */}
      <div className="hidden lg:flex flex-1 relative items-center justify-center bg-[#020617] overflow-hidden">
        {/* Dégradé radial pour l'effet de profondeur bleu */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_var(--tw-gradient-stops))] from-blue-600/30 via-transparent to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-br from-blue-700 via-[#0f172a] to-black" />
        
        {/* Formes abstraites */}
        <div className="absolute top-[-20%] right-[-10%] w-[600px] h-[600px] bg-blue-500/10 rounded-full blur-[120px]" />

        <div className="relative z-10 p-16 max-w-2xl">
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            className="space-y-8"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-bold tracking-widest uppercase">
              <Zap className="w-3 h-3 fill-current" /> Système de gestion intelligente
            </div>
            
            <h1 className="text-6xl font-black text-white leading-[1.1] tracking-tighter">
              L'excellence dans la <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-blue-200">
                gestion documentaire.
              </span>
            </h1>

            <p className="text-xl text-slate-400 leading-relaxed font-medium">
              Une interface épurée pour des performances brutes. 
              Centralisez, sécurisez et collaborez sur vos fichiers en temps réel.
            </p>

            <div className="grid grid-cols-2 gap-8 pt-8 border-t border-white/10">
              <div>
                <h4 className="text-white font-bold text-lg">99.9%</h4>
                <p className="text-slate-500 text-sm">Disponibilité garantie</p>
              </div>
              <div>
                <h4 className="text-white font-bold text-lg">AES-256</h4>
                <p className="text-slate-500 text-sm">Chiffrement de grade militaire</p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Footer branding */}
        <div className="absolute bottom-8 right-12 flex items-center gap-4">
          <div className="h-px w-12 bg-white/20"></div>
          <span className="text-white/30 text-[10px] font-black uppercase tracking-[0.3em]">Docflow Enterprise Edition</span>
        </div>
      </div>
    </div>
  );
}