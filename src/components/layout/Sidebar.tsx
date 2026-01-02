import {
  LayoutDashboard,
  FileText,
  Tags,
  Upload,
  Users,
  Shield,
  Settings,
  FileStack,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Lock,
  Archive,
  ChevronDown,
  ChevronUp,
  LogOut
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { useNavigate, NavLink, useLocation } from "react-router-dom";
import { authService } from "@/services/authService";

// Structure des items de navigation
interface NavItem {
  title: string;
  icon: React.ComponentType<any>;
  url: string;
  colorClass?: string;
}

interface NavGroup {
  id: string;
  title: string;
  icon: React.ComponentType<any>;
  items: NavItem[];
}

// Items principaux directement cliquables
const mainNavItem: NavItem = { title: "Dashboard", icon: LayoutDashboard, url: "/" };

// Groupes pliables
const navGroups: NavGroup[] = [
  {
    id: "documents_management",
    title: "Gestion des documents",
    icon: FileText,
    items: [
      { title: "Upload", icon: Upload, url: "/upload" },
      { title: "Documents", icon: FileText, url: "/documents" },
      { title: "Espace privé", icon: Lock, url: "/private-space", colorClass: "text-blue-600" },
      { title: "Archives", icon: Archive, url: "/archives", colorClass: "text-amber-600" },
      { title: "Corbeille", icon: Trash2, url: "/trash", colorClass: "text-orange-600" },
    ],
  },
  {
    id: "organization",
    title: "Organisation",
    icon: Tags,
    items: [
      { title: "Catégories", icon: Tags, url: "/categories" },
    ],
  },
  {
    id: "users_roles",
    title: "Utilisateurs & Accès",
    icon: Users,
    items: [
      { title: "Utilisateurs", icon: Users, url: "/users" },
      { title: "Rôles", icon: Shield, url: "/roles" },
    ],
  },
  {
    id: "monitoring",
    title: "Suivi & Audit",
    icon: FileStack,
    items: [
      { title: "Audit", icon: FileStack, url: "/audit" },
    ],
  },
];

// Item Paramètres (non pliable)
const settingsItem: NavItem = { title: "Paramètres", icon: Settings, url: "/settings" };

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  
  // Tous les groupes sont fermés par défaut
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  const navigate = useNavigate();
  const location = useLocation();

  const toggleGroup = (groupId: string) => {
    setExpandedGroups(prev => {
      const newSet = new Set(prev);
      if (newSet.has(groupId)) newSet.delete(groupId);
      else newSet.add(groupId);
      return newSet;
    });
  };

  const handleLogout = () => {
    authService.logout();
    navigate("/login");
  };

  const userRole = (() => {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      return user?.role?.name?.toLowerCase() || null;
    } catch { return null; }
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

      {/* Navigation Scrollable - Contenu principal */}
      <nav className="flex-1 p-3 space-y-2 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200">
        {/* Dashboard en haut */}
        <div className="mb-2">
          <NavLink
            to={mainNavItem.url}
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
              "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
              location.pathname === mainNavItem.url && "bg-blue-50 text-blue-700 font-medium",
              collapsed ? "justify-center px-2" : ""
            )}
            title={collapsed ? mainNavItem.title : undefined}
          >
            <mainNavItem.icon
              className={cn(
                "w-5 h-5 shrink-0",
                location.pathname === mainNavItem.url ? "text-blue-600" : "text-slate-500"
              )}
            />
            {!collapsed && <span>{mainNavItem.title}</span>}
          </NavLink>
        </div>

        {/* Groupes pliables */}
        {navGroups.map((group) => (
          <div key={group.id} className="mb-2">
            {/* Titre du groupe (Bouton Accordéon) */}
            <Button
              variant="ghost"
              className={cn(
                "w-full flex items-center justify-between font-semibold py-2 px-3 rounded-lg transition-colors",
                "text-slate-700 hover:bg-slate-100 hover:text-slate-900",
                collapsed ? "justify-center p-0 h-10 w-10 mx-auto" : ""
              )}
              onClick={() => toggleGroup(group.id)}
              title={collapsed ? group.title : undefined}
            >
              <div className={cn("flex items-center gap-3", collapsed && "justify-center w-full")}>
                <group.icon className="w-5 h-5 shrink-0 text-slate-500" />
                {!collapsed && <span className="text-sm">{group.title}</span>}
              </div>
              {!collapsed && (expandedGroups.has(group.id) ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              ))}
            </Button>

            {/* Liste des sous-items */}
            {!collapsed && expandedGroups.has(group.id) && (
              <div className="mt-1 ml-4 border-l-2 border-slate-100 pl-2 space-y-1 animate-in slide-in-from-top-2 duration-200">
                {group.items.map((item) => {
                  const isActive = location.pathname === item.url;
                  return (
                    <NavLink
                      key={item.url}
                      to={item.url}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                        "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                        isActive && "bg-blue-50 text-blue-700 font-medium"
                      )}
                    >
                      <item.icon
                        className={cn(
                          "w-4 h-4 shrink-0",
                          item.colorClass ? item.colorClass : (isActive ? "text-blue-600" : "text-slate-400")
                        )}
                      />
                      <span>{item.title}</span>
                    </NavLink>
                  );
                })}
              </div>
            )}
          </div>
        ))}

        {/* Paramètres directement après les groupes */}
        <div className="mt-2 pt-2 border-t border-slate-100">
          <NavLink
            to={settingsItem.url}
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
              "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
              location.pathname === settingsItem.url && "bg-blue-50 text-blue-700 font-medium",
              collapsed ? "justify-center px-2" : ""
            )}
            title={collapsed ? settingsItem.title : undefined}
          >
            <settingsItem.icon
              className={cn(
                "w-5 h-5 shrink-0",
                location.pathname === settingsItem.url ? "text-blue-600" : "text-slate-500"
              )}
            />
            {!collapsed && <span>{settingsItem.title}</span>}
          </NavLink>
        </div>

        {/* Bouton Add Company (Admin Only) - Style amélioré */}
        {userRole === "super_admin" && (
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
        )}
      </nav>

      {/* Footer : Déconnexion seulement */}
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