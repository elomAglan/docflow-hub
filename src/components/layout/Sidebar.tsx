import {
  LayoutDashboard, FileText, Tags, Upload, Users, Shield, Settings,
  Trash2, Lock, Archive, Plus, LogOut, ChevronLeft, ChevronRight, 
  CreditCard, ClipboardList, Building2, History, Layers 
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { useNavigate, NavLink, useLocation } from "react-router-dom";
import { authService } from "@/services/authService";

interface NavItem {
  title: string;
  icon: React.ComponentType<any>;
  url: string;
  roles?: string[]; 
  requiresPrivateAccess?: boolean; // Nouvelle propriété optionnelle
}

const navItems: NavItem[] = [
  { title: "Tableau de bord", icon: LayoutDashboard, url: "/", roles: ["ADMIN"] },
  { title: "Téléverser", icon: Upload, url: "/upload" },
  { title: "Documents", icon: FileText, url: "/documents" },
  // ✅ Corrigé : Ajout d'un flag pour l'accès privé
  { title: "Espace privé", icon: Lock, url: "/private-space", requiresPrivateAccess: true },
  { title: "Archives", icon: Archive, url: "/archives" },
  { title: "Corbeille", icon: Trash2, url: "/trash" },
  { title: "Catégories", icon: Tags, url: "/categories" },
  { title: "Abonnement", icon: History, url: "/subscription-history", roles: ["ADMIN"] },
  { title: "Départements", icon: Building2, url: "/departments", roles: ["ADMIN", "MANAGER"] }, 
  { title: "Utilisateurs", icon: Users, url: "/users", roles: ["ADMIN"] },
  { title: "Rôles", icon: Shield, url: "/roles", roles: ["ADMIN"] },
  { title: "Audit & Logs", icon: ClipboardList, url: "/audit", roles: ["ADMIN"] },
  { title: "Paramètres", icon: Settings, url: "/settings", roles: ["ADMIN"] },
];

const superAdminNavItems: NavItem[] = [
  { title: "Dashboard", icon: LayoutDashboard, url: "/" },
  { title: "Espace privé", icon: Lock, url: "/private-space" }, // Le SuperAdmin y a accès par défaut
  { title: "Configuration Plans", icon: Layers, url: "/plans-config" },
  { title: "Abonnements", icon: CreditCard, url: "/subscriptions" },
  { title: "Historique Subs", icon: History, url: "/subscription-history" },
  { title: "Audit Global", icon: ClipboardList, url: "/audit" },
  { title: "Paramètres", icon: Settings, url: "/settings" },
];

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Récupération des données utilisateur
  const userData = (() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "{}");
    } catch { return null; }
  })();

  const userRole = (() => {
    const roleStr = typeof userData?.role === 'object' ? userData.role.name : userData?.role;
    return (roleStr || "").toUpperCase();
  })();

  const hasPrivateAccess = userData?.hasPrivateSpaceAccess === true;
  const isSuperAdmin = userRole === "SUPERADMIN" || userRole === "SUPER_ADMIN";

  // ✅ Filtrage complet des items
  const currentNavItems = isSuperAdmin 
    ? superAdminNavItems 
    : navItems.filter(item => {
        // 1. Vérification de l'accès à l'espace privé
        if (item.requiresPrivateAccess && !hasPrivateAccess) {
          return false;
        }

        // 2. Vérification des rôles
        if (!item.roles) return true;
        return item.roles.includes(userRole);
      });

  const handleLogout = () => {
    authService.logout();
    navigate("/login");
  };

  return (
    <aside className={cn(
        "flex flex-col border-r bg-white transition-all duration-300 h-screen sticky top-0 z-40 shadow-[1px_0_0_0_rgba(0,0,0,0.05)]",
        collapsed ? "w-20" : "w-64"
      )}>
      
      {/* Header avec Logo */}
      <div className="flex items-center px-4 h-20 shrink-0 border-b border-slate-50">
        <div className={cn("flex items-center w-full transition-all", collapsed ? "justify-center" : "justify-between")}>
            <div className="flex items-center gap-3">
              <img src="/paper.png" alt="Logo" className="w-8 h-8 object-contain shrink-0" />
              {!collapsed && (
                <span className="font-black text-lg tracking-tighter text-slate-900 animate-in fade-in slide-in-from-left-1 duration-200">
                  DOCFLOW
                </span>
              )}
            </div>
            
            <button 
              onClick={() => setCollapsed(!collapsed)}
              className={cn(
                "p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-900 transition-colors",
                collapsed ? "absolute -right-3 top-7 bg-white border border-slate-200 shadow-sm z-50 rounded-full" : ""
              )}
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
        </div>
      </div>

      {/* Navigation principale */}
      <nav className="flex-1 px-3 space-y-1 overflow-y-auto py-6 custom-scrollbar">
        {currentNavItems.map((item) => {
          const isActive = location.pathname === item.url;
          return (
            <NavLink
              key={item.url}
              to={item.url}
              className={cn(
                "group flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] transition-all duration-200",
                "text-slate-500 hover:bg-slate-50 hover:text-slate-900",
                isActive && "bg-slate-900 text-white font-bold shadow-md shadow-slate-200 hover:bg-slate-800 hover:text-white",
                collapsed ? "justify-center px-0 w-11 mx-auto" : ""
              )}
            >
              <item.icon className={cn(
                  "w-4.5 h-4.5 shrink-0", 
                  isActive ? "text-white" : "text-slate-400 group-hover:text-slate-900"
                )} 
              />
              {!collapsed && <span className="truncate tracking-tight">{item.title}</span>}
            </NavLink>
          );
        })}

        {isSuperAdmin && !collapsed && (
          <div className="pt-6 mt-6 border-t border-slate-100 px-2">
            <Button
              className="w-full gap-2 bg-slate-50 text-slate-900 hover:bg-slate-100 border border-slate-200 rounded-xl h-10 shadow-none transition-all"
              onClick={() => navigate("/add-company")}
            >
              <Plus className="w-4 h-4" />
              <span className="text-[11px] font-bold uppercase tracking-wider">Entreprise</span>
            </Button>
          </div>
        )}
      </nav>

      {/* Section Footer */}
      <div className="p-3 border-t border-slate-50">
        <button
          onClick={handleLogout}
          className={cn(
            "w-full flex items-center gap-3 px-3 py-3 rounded-xl text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-all text-sm font-semibold", 
            collapsed ? "justify-center px-0 w-11 mx-auto" : "justify-start"
          )}
        >
          <LogOut className="w-4.5 h-4.5 shrink-0" />
          {!collapsed && <span>Déconnexion</span>}
        </button>
      </div>
    </aside>
  );
}