import {
  LayoutDashboard, FileText, Tags, Upload, Users, Shield, Settings,
  Trash2, Lock, Archive, Plus, LogOut, ChevronLeft, ChevronRight, 
  CreditCard, ClipboardList 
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
  colorClass?: string;
  adminOnly?: boolean; 
}

/* =====================================================
    1. NAVIGATION GÉNÉRALE
===================================================== */
const navItems: NavItem[] = [
  // 🔹 DASHBOARD : Restreint à l'ADMIN uniquement
  { title: "Dashboard", icon: LayoutDashboard, url: "/", adminOnly: true },
  
  { title: "Upload", icon: Upload, url: "/upload" },
  { title: "Documents", icon: FileText, url: "/documents" },
  { title: "Espace privé", icon: Lock, url: "/private-space", colorClass: "text-blue-600" },
  { title: "Archives", icon: Archive, url: "/archives", colorClass: "text-amber-600" },
  { title: "Corbeille", icon: Trash2, url: "/trash", colorClass: "text-orange-600" },
  { title: "Catégories", icon: Tags, url: "/categories" },
  { title: "Départements", icon: Users, url: "/departments" }, 
  
  // --- Éléments ADMIN ---
  { title: "Utilisateurs", icon: Users, url: "/users", adminOnly: true },
  { title: "Rôles", icon: Shield, url: "/roles", adminOnly: true },
  { title: "Audit & Logs", icon: ClipboardList, url: "/audit", adminOnly: true, colorClass: "text-indigo-600" },
  { title: "Paramètres", icon: Settings, url: "/settings", adminOnly: true },
];

/* =====================================================
    2. NAVIGATION SUPER ADMIN
===================================================== */
const superAdminNavItems: NavItem[] = [
  { title: "Dashboard", icon: LayoutDashboard, url: "/" },
  { title: "Espace privé", icon: Lock, url: "/private-space", colorClass: "text-blue-600" },
  { title: "Abonnements", icon: CreditCard, url: "/subscriptions" },
  { title: "Départements", icon: Users, url: "/departments" },
  { title: "Audit Global", icon: ClipboardList, url: "/audit", colorClass: "text-indigo-600" },
  { title: "Paramètres", icon: Settings, url: "/settings" },
];

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Récupération du rôle
  const userRole = (() => {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      return (user?.role?.name || user?.role || "").toUpperCase();
    } catch { return ""; }
  })();

  const isSuperAdmin = userRole === "SUPER_ADMIN";
  const isAdmin = userRole === "ADMIN";

  // LOGIQUE DE FILTRAGE
  // Si Admin -> voit tout (items normaux + items adminOnly)
  // Si User/Manager -> ne voit que les items où adminOnly n'est pas true
  const currentNavItems = isSuperAdmin 
    ? superAdminNavItems 
    : navItems.filter(item => !item.adminOnly || isAdmin);

  const handleLogout = () => {
    authService.logout();
    navigate("/login");
  };

  return (
    <aside className={cn(
        "flex flex-col border-r bg-white transition-all duration-300 h-screen sticky top-0 shadow-sm z-40",
        collapsed ? "w-20" : "w-64"
      )}>
      
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b h-16 shrink-0">
        {!collapsed && (
          <div className="flex items-center gap-2 animate-in fade-in duration-300">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shadow-md">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-lg text-slate-800">DocFlow</span>
          </div>
        )}
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={() => setCollapsed(!collapsed)} 
          className={cn("text-slate-500", collapsed && "mx-auto")}
        >
          {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
        </Button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {currentNavItems.map((item) => {
          const isActive = location.pathname === item.url;
          return (
            <NavLink
              key={item.url}
              to={item.url}
              className={cn(
                "group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200",
                "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                isActive && "bg-blue-50 text-blue-700 font-semibold",
                collapsed ? "justify-center px-2" : ""
              )}
              title={collapsed ? item.title : undefined}
            >
              <item.icon className={cn(
                  "w-5 h-5 shrink-0",
                  item.colorClass ? item.colorClass : isActive ? "text-blue-600" : "text-slate-400"
                )} 
              />
              {!collapsed && <span>{item.title}</span>}
            </NavLink>
          );
        })}

        {/* Action Super Admin */}
        {isSuperAdmin && !collapsed && (
          <div className="pt-4 mt-4 border-t border-slate-100">
            <Button
              variant="outline"
              className="w-full gap-2 border-dashed border-blue-200 text-blue-600 hover:bg-blue-50"
              onClick={() => navigate("/add-company")}
            >
              <Plus className="w-4 h-4" />
              Créer entreprise
            </Button>
          </div>
        )}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t bg-slate-50/50">
        <Button
          variant="ghost"
          onClick={handleLogout}
          className={cn(
            "group w-full flex items-center gap-2 text-red-600 hover:bg-red-50", 
            collapsed ? "justify-center px-0" : "justify-start px-3"
          )}
        >
          <LogOut className="w-5 h-5 shrink-0 transition-transform group-hover:-translate-x-1" />
          {!collapsed && <span className="font-semibold">Déconnexion</span>}
        </Button>
      </div>
    </aside>
  );
}