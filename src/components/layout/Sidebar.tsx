import {
  LayoutDashboard,
  FileText,
  Tags,
  Upload,
  Users,
  Shield,
  Settings,
  FileStack,
  Trash2,
  Lock,
  Archive,
  Plus,
  LogOut,
  ChevronLeft,
  ChevronRight
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { useNavigate, NavLink, useLocation } from "react-router-dom";
import { authService } from "@/services/authService";

// Structure d'un item de navigation
interface NavItem {
  title: string;
  icon: React.ComponentType<any>;
  url: string;
  colorClass?: string;
}

// Liste directe des items principaux
const navItems: NavItem[] = [
  { title: "Dashboard", icon: LayoutDashboard, url: "/" },
  { title: "Upload", icon: Upload, url: "/upload" },
  { title: "Documents", icon: FileText, url: "/documents" },
  { title: "Espace privé", icon: Lock, url: "/private-space", colorClass: "text-blue-600" },
  { title: "Archives", icon: Archive, url: "/archives", colorClass: "text-amber-600" },
  { title: "Corbeille", icon: Trash2, url: "/trash", colorClass: "text-orange-600" },
  { title: "Catégories", icon: Tags, url: "/categories" },
  { title: "Utilisateurs", icon: Users, url: "/users" },
  { title: "Rôles", icon: Shield, url: "/roles" },
  { title: "Audit", icon: FileStack, url: "/audit" },
  { title: "Paramètres", icon: Settings, url: "/settings" },
];

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    authService.logout();
    navigate("/login");
  };

  // Récupération du rôle utilisateur
  const userRole = (() => {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      return user?.role?.name?.toLowerCase() || null;
    } catch {
      return null;
    }
  })();

  return (
    <aside
      className={cn(
        "flex flex-col border-r bg-white transition-all duration-300 h-screen sticky top-0 shadow-sm",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b h-16 shrink-0">
        {!collapsed && (
          <div className="flex items-center gap-2 animate-in fade-in duration-300">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shadow-md">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-lg text-slate-800">DocManager</span>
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

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200">
        {navItems.map((item) => {
          const isActive = location.pathname === item.url;
          return (
            <NavLink
              key={item.url}
              to={item.url}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                isActive && "bg-blue-50 text-blue-700 font-medium",
                collapsed ? "justify-center px-2" : ""
              )}
              title={collapsed ? item.title : undefined}
            >
              <item.icon
                className={cn(
                  "w-5 h-5 shrink-0",
                  item.colorClass ? item.colorClass : isActive ? "text-blue-600" : "text-slate-500"
                )}
              />
              {!collapsed && <span>{item.title}</span>}
            </NavLink>
          );
        })}

        {/* 🔹 Super Admin uniquement : Abonnements et Créer entreprise */}
        {userRole === "super_admin" && (
          <>
            <NavLink
              to="/subscriptions"
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors mt-1",
                "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                location.pathname === "/subscriptions" && "bg-blue-50 text-blue-700 font-medium",
                collapsed ? "justify-center px-2" : ""
              )}
              title={collapsed ? "Abonnements" : undefined}
            >
              <Tags className="w-5 h-5 shrink-0" />
              {!collapsed && <span>Abonnements</span>}
            </NavLink>

            {/* Créer entreprise : dernier bouton */}
            <div className="pt-2 mt-2 border-t border-slate-100">
              <Button
                variant="outline"
                className={cn(
                  "w-full gap-2 border-dashed",
                  "border-blue-300 text-blue-600 bg-blue-50/50 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-400",
                  collapsed && "px-0 border-none h-10 w-10 mx-auto"
                )}
                onClick={() => navigate("/add-company")}
                title={collapsed ? "Créer entreprise" : undefined}
              >
                <Plus className={cn("w-4 h-4", !collapsed && "text-blue-600")} />
                {!collapsed && "Créer entreprise"}
              </Button>
            </div>
          </>
        )}
      </nav>

      {/* Footer : Déconnexion */}
      <div className="p-3 border-t border-slate-100 bg-slate-50/50">
        <Button
          variant="ghost"
          onClick={handleLogout}
          className={cn(
            "w-full flex items-center gap-2 text-red-600 hover:text-red-700 hover:bg-red-50 transition-colors",
            collapsed ? "justify-center px-0" : "justify-start px-3"
          )}
        >
          <LogOut className="w-5 h-5 shrink-0" />
          {!collapsed && <span className="font-medium">Déconnexion</span>}
        </Button>
      </div>
    </aside>
  );
}
