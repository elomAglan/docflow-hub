// src/pages/Login.tsx
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Mail, Lock, AlertCircle, CheckCircle, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { authService } from "@/services/authService";
import { motion, AnimatePresence } from "framer-motion";

interface LoginProps {
  onLogin?: () => void;
}

type AlertType = "success" | "error" | "warning" | null;

interface Alert {
  id: number;
  type: AlertType;
  message: string;
}

export default function Login({ onLogin }: LoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const navigate = useNavigate();

  const addAlert = (type: AlertType, message: string) => {
    const id = Date.now();
    setAlerts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => removeAlert(id), 5000);
  };

  const removeAlert = (id: number) => {
    setAlerts((prev) => prev.filter((alert) => alert.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !password) {
      addAlert("warning", "Veuillez remplir tous les champs.");
      return;
    }

    setLoading(true);
    try {
      const data = await authService.login({ email, password });

      // ✅ Vérification du token
      const token = authService.getToken();
      if (!token) {
        throw new Error("Token non reçu - contactez l'administrateur");
      }

      console.log('✅ Connexion réussie, token présent');
      
      addAlert("success", "Connexion réussie ! Redirection...");
      
      // Redirection après un court délai pour voir le message de succès
      setTimeout(() => {
        onLogin?.();
        navigate("/");
      }, 800);
      
    } catch (err: any) {
      console.error('❌ Erreur de connexion:', err);
      addAlert("error", err.message || "Identifiants invalides");
    } finally {
      setLoading(false);
    }
  };

  const getAlertStyle = (type: AlertType) => {
    switch (type) {
      case "success": return "bg-emerald-50 border-emerald-200 text-emerald-800";
      case "error": return "bg-rose-50 border-rose-200 text-rose-800";
      case "warning": return "bg-amber-50 border-amber-200 text-amber-800";
      default: return "bg-gray-50 border-gray-200 text-gray-800";
    }
  };

  return (
    <div className="relative flex items-center justify-center min-h-screen bg-gray-50 px-4">
      {/* Alertes */}
      <div className="fixed top-4 right-4 z-[100] space-y-3 w-full max-w-sm">
        <AnimatePresence>
          {alerts.map((alert) => (
            <motion.div
              key={alert.id}
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 50 }}
              className={`flex items-center justify-between p-4 rounded-xl border shadow-lg ${getAlertStyle(alert.type)}`}
            >
              <div className="flex items-center gap-3">
                {alert.type === "success" ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                <p className="text-sm font-medium">{alert.message}</p>
              </div>
              <button onClick={() => removeAlert(alert.id)} className="ml-4 hover:opacity-70">
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-xl p-8 space-y-6 border border-gray-100 relative overflow-hidden">
          
          {/* Overlay de chargement */}
          {loading && (
            <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] flex items-center justify-center z-20">
              <div className="flex flex-col items-center gap-2">
                <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
                <p className="text-sm font-medium text-blue-600 italic">Vérification...</p>
              </div>
            </div>
          )}

          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center w-12 h-12 bg-blue-600 rounded-xl mb-2 text-white">
              <Lock className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800">Connexion</h2>
            <p className="text-gray-500 text-sm">Accédez à votre espace DocFlow</p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-semibold text-gray-700">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 h-11 transition-all"
                  placeholder="nom@exemple.com"
                  disabled={loading}
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="text-sm font-semibold text-gray-700">Mot de passe</label>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 h-11 transition-all"
                  placeholder="••••••••"
                  disabled={loading}
                  autoComplete="current-password"
                />
              </div>
            </div>
          </div>

          <Button
            type="submit"
            className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-all"
            disabled={loading}
          >
            {loading ? "Connexion en cours..." : "Se connecter"}
          </Button>

          {/* Info pour tester */}
          <div className="text-center pt-4 border-t">
            <p className="text-xs text-gray-400">
              Credentials de test: admin@docflow.com / admin123
            </p>
          </div>
        </form>
      </motion.div>
    </div>
  );
}