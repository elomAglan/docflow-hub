import {
  LayoutDashboard, FileText, Tags, Upload, Users, Shield, Settings,
  Trash2, Lock, Archive, Plus, LogOut, ChevronLeft, ChevronRight, 
  CreditCard, ClipboardList, Building2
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

const navItems: NavItem[] = [
  { title: "Dashboard", icon: LayoutDashboard, url: "/", adminOnly: true },
  { title: "Upload", icon: Upload, url: "/upload", colorClass: "text-blue-500" },
  { title: "Documents", icon: FileText, url: "/documents" },
  { title: "Espace privé", icon: Lock, url: "/private-space", colorClass: "text-indigo-600" },
  { title: "Archives", icon: Archive, url: "/archives", colorClass: "text-amber-600" },
  { title: "Corbeille", icon: Trash2, url: "/trash", colorClass: "text-rose-600" },
  { title: "Catégories", icon: Tags, url: "/categories" },
  { title: "Départements", icon: Building2, url: "/departments", colorClass: "text-cyan-600" }, 
  { title: "Utilisateurs", icon: Users, url: "/users", adminOnly: true, colorClass: "text-emerald-600" },
  { title: "Rôles", icon: Shield, url: "/roles", adminOnly: true },
  { title: "Audit & Logs", icon: ClipboardList, url: "/audit", adminOnly: true, colorClass: "text-slate-500" },
  { title: "Paramètres", icon: Settings, url: "/settings", adminOnly: true },
];

const superAdminNavItems: NavItem[] = [
  { title: "Dashboard", icon: LayoutDashboard, url: "/" },
  { title: "Espace privé", icon: Lock, url: "/private-space", colorClass: "text-blue-600" },
  { title: "Abonnements", icon: CreditCard, url: "/subscriptions", colorClass: "text-emerald-600" },
  { title: "Départements", icon: Building2, url: "/departments" },
  { title: "Audit Global", icon: ClipboardList, url: "/audit" },
  { title: "Paramètres", icon: Settings, url: "/settings" },
];

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const userRole = (() => {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      return (user?.role?.name || user?.role || "").toUpperCase();
    } catch { return ""; }
  })();

  const isSuperAdmin = userRole === "SUPER_ADMIN";
  const isAdmin = userRole === "ADMIN";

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
      
      {/* Header - Animation simplifiée */}
      <div className="flex items-center justify-between p-4 border-b h-16 shrink-0">
        {!collapsed && (
          <div className="flex items-center gap-2 animate-in fade-in duration-500">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shadow-sm transition-transform hover:scale-105">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-lg text-slate-800 tracking-tight">DocFlow</span>
          </div>
        )}
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={() => setCollapsed(!collapsed)} 
          className={cn("text-slate-500 hover:bg-slate-100", collapsed && "mx-auto")}
        >
          {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
        </Button>
      </div>

      {/* Navigation - Micro-interactions douces */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {currentNavItems.map((item) => {
          const isActive = location.pathname === item.url;
          return (
            <NavLink
              key={item.url}
              to={item.url}
              className={cn(
                "group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-200",
                "text-slate-600 hover:bg-slate-50 hover:text-blue-600",
                isActive && "bg-blue-50 text-blue-700 font-semibold",
                collapsed ? "justify-center px-2" : ""
              )}
            >
              <item.icon className={cn(
                  "w-5 h-5 shrink-0 transition-transform duration-200 ease-out", 
                  "group-hover:scale-110", // 🔹 Zoom très léger
                  item.colorClass && !isActive ? item.colorClass : isActive ? "text-blue-600" : "text-slate-400 group-hover:text-blue-500"
                )} 
              />
              {!collapsed && (
                <span className="truncate">
                  {item.title}
                </span>
              )}
            </NavLink>
          );
        })}

        {isSuperAdmin && !collapsed && (
          <div className="pt-4 mt-4 border-t border-slate-100 px-2">
            <Button
              variant="outline"
              className="w-full gap-2 border-dashed border-blue-200 text-blue-600 hover:bg-blue-50 transition-colors"
              onClick={() => navigate("/add-company")}
            >
              <Plus className="w-4 h-4" />
              Créer entreprise
            </Button>
          </div>
        )}
      </nav>

      {/* Footer - Bouton Logout fixe */}
      <div className="p-3 border-t bg-slate-50/50">
        <Button
          variant="ghost"
          onClick={handleLogout}
          className={cn(
            "w-full flex items-center gap-2 text-red-600 hover:bg-red-50 transition-colors", 
            collapsed ? "justify-center px-0" : "justify-start px-3"
          )}
        >
          <LogOut className="w-5 h-5 shrink-0" />
          {!collapsed && <span className="font-semibold text-sm">Déconnexion</span>}
        </Button>
      </div>
    </aside>
  );
}