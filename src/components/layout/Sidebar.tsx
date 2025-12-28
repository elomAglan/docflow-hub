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
  Lock // ✅ Icone pour l'espace privé
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { useNavigate, NavLink } from "react-router-dom";

const navItems = [
  { title: "Dashboard", icon: LayoutDashboard, url: "/" },
  { title: "Documents", icon: FileText, url: "/documents" },
  { title: "Espace privé", icon: Lock, url: "/private-space" }, // ✅ Espace privé
  { title: "Catégories", icon: Tags, url: "/categories" },
  { title: "Corbeille", icon: Trash2, url: "/trash" },
  { title: "Upload", icon: Upload, url: "/upload" },
  { title: "Utilisateurs", icon: Users, url: "/users" },
  { title: "Rôles", icon: Shield, url: "/roles" },
  { title: "Audit", icon: FileStack, url: "/audit" },
  { title: "Paramètres", icon: Settings, url: "/settings" }
];

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();

  // Lecture du rôle depuis le localStorage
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
        "flex flex-col border-r bg-card transition-all duration-300 h-screen sticky top-0",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <FileText className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-semibold text-lg">DocManager</span>
          </div>
        )}

        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          className={cn("ml-auto", collapsed && "mx-auto")}
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </Button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.url}
            to={item.url}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors",
                collapsed && "justify-center",
                isActive && "bg-primary/10 text-primary font-medium"
              )
            }
          >
            <item.icon
              className={cn(
                "w-5 h-5 flex-shrink-0",
                item.url === "/trash" && "text-orange-500/80",
                item.url === "/private-space" && "text-blue-500/80"
              )}
            />
            {!collapsed && <span>{item.title}</span>}
          </NavLink>
        ))}

        {/* Bouton Add Company visible seulement si super_admin */}
        {userRole === "super_admin" && (
          <div className="pt-4 mt-4 border-t">
            <Button
              variant="outline"
              className={cn(
                "w-full gap-2 flex items-center justify-center",
                collapsed && "px-0 border-none"
              )}
              onClick={() => navigate("/add-company")}
            >
              <Plus className="w-4 h-4" />
              {!collapsed && "Ajouter une entreprise"}
            </Button>
          </div>
        )}
      </nav>
    </aside>
  );
}
