import { useState, useRef, useEffect } from "react";
import { Bell, Search, User, LogOut, Settings, Plus, MessageSquare } from "lucide-react";
import { authService } from "@/services/authService";

// -----------------------------
// Button
// -----------------------------
type ButtonProps = {
  className?: string;
  onClick?: () => void;
  children: React.ReactNode;
};

const Button = ({ className = "", onClick, children }: ButtonProps) => (
  <button
    type="button"
    className={`p-2 rounded-lg hover:bg-gray-100 transition-colors ${className}`}
    onClick={onClick}
  >
    {children}
  </button>
);

// -----------------------------
// Input
// -----------------------------
type InputProps = {
  placeholder?: string;
  className?: string;
};

const Input = ({ placeholder, className = "" }: InputProps) => (
  <input
    type="text"
    placeholder={placeholder}
    className={`border p-2 rounded-lg w-full ${className}`}
  />
);

// =============================
// Topbar Component
// =============================
export function Topbar() {
  const [openProfile, setOpenProfile] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  // 🔹 Utilisateur connecté
  const user = authService.getUser();
  const userInitial = user?.name
    ? user.name.charAt(0).toUpperCase()
    : "?";

  // 🔹 Fermeture du menu au clic extérieur
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setOpenProfile(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // 🔹 Déconnexion
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("access_token");
    window.location.href = "/login";
  };

  return (
    <header className="sticky top-0 z-10 flex items-center justify-between border-b bg-card px-6 py-3 shadow-sm">
      
      {/* 🔍 Recherche */}
      <div className="flex-1 max-w-xl relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
        <Input
          placeholder="Rechercher des documents..."
          className="pl-10 h-10 border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
        />
      </div>

      {/* 🔹 Actions */}
      <div className="flex items-center gap-2">
        
        {/* ➕ Ajouter */}
        <Button className="rounded-full" onClick={() => console.log("Ajouter")}>
          <Plus className="w-5 h-5 text-gray-700" />
        </Button>

        {/* 💬 Discussion */}
        <Button className="rounded-full" onClick={() => console.log("Chat")}>
          <MessageSquare className="w-5 h-5 text-gray-700" />
        </Button>

        {/* 🔔 Notifications */}
        <Button className="relative rounded-full">
          <Bell className="w-5 h-5 text-gray-700" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
        </Button>

        {/* 👤 Profil */}
        <div className="relative" ref={profileRef}>
          <Button
            className="p-1 rounded-full"
            onClick={() => setOpenProfile(!openProfile)}
          >
            {/* Avatar lettre */}
            <div className="w-9 h-9 rounded-full bg-primary text-white flex items-center justify-center font-semibold uppercase">
              {userInitial}
            </div>
          </Button>

          {/* 📂 Menu Profil */}
          {openProfile && (
            <div className="absolute right-0 mt-2 w-48 bg-white border rounded-lg shadow-lg py-2 z-50">
              <button
                className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-2"
                onClick={() => (window.location.href = "/profile")}
              >
                <User className="w-4 h-4" />
                Profil
              </button>

              <button
                className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-2"
                onClick={() => (window.location.href = "/settings")}
              >
                <Settings className="w-4 h-4" />
                Paramètres
              </button>

              <div className="border-t my-1" />

              <button
                className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-2 text-red-600"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4" />
                Déconnexion
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
