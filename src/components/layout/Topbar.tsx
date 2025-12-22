import { useState, useRef, useEffect } from "react";
import { Bell, Search, User, LogOut, Settings } from "lucide-react";

// Typage pour le Button
type ButtonProps = {
  className?: string;
  onClick?: () => void;
  children: React.ReactNode;
};

const Button = ({ className, onClick, children }: ButtonProps) => (
  <button
    className={`p-2 rounded-lg hover:bg-gray-100 transition-colors ${className}`}
    onClick={onClick}
  >
    {children}
  </button>
);

// Typage pour l'Input
type InputProps = {
  placeholder?: string;
  className?: string;
};

const Input = ({ placeholder, className }: InputProps) => (
  <input
    type="text"
    placeholder={placeholder}
    className={`border p-2 rounded-lg w-full ${className}`}
  />
);

export function Topbar() {
  const [openProfile, setOpenProfile] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  // Fermer le menu profil quand on clique en dehors
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setOpenProfile(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    window.location.href = "/login"; // redirection après déconnexion
  };

  return (
    <header className="sticky top-0 z-10 flex items-center justify-between border-b bg-card px-6 py-3 shadow-sm">
      {/* Search */}
      <div className="flex-1 max-w-xl relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
        <Input
          placeholder="Rechercher des documents..."
          className="pl-10 h-10 border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
        />
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <Button className="relative p-2 rounded-full">
          <Bell className="w-5 h-5 text-gray-700" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
        </Button>

        <div className="relative" ref={profileRef}>
          <Button
            className="p-2 rounded-full"
            onClick={() => setOpenProfile(!openProfile)}
          >
            <User className="w-5 h-5 text-gray-700" />
          </Button>

          {openProfile && (
            <div className="absolute right-0 mt-2 w-48 bg-white border rounded-lg shadow-lg py-2 z-50">
              <button
                className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-2"
                onClick={() => (window.location.href = "/profile")}
              >
                <User className="w-4 h-4" /> Profil
              </button>
              <button
                className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-2"
                onClick={() => (window.location.href = "/settings")}
              >
                <Settings className="w-4 h-4" /> Paramètres
              </button>
              <button
                className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-2 text-red-600"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4" /> Déconnexion
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
