import { useState, useRef, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Search, User, LogOut, Plus, X, FileText, ChevronDown } from "lucide-react";
import { authService } from "@/services/authService";
import { documentService, Document } from "@/services/document.service";
import { cn } from "@/lib/utils";

const API_URL = "http://localhost:3000";

export function Topbar() {
  const navigate = useNavigate();
  const [openProfile, setOpenProfile] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [allDocs, setAllDocs] = useState<Document[]>([]);
  const [showPalette, setShowPalette] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const profileRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const user = authService.getUser();
  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : "?";
  const avatarUrl = user?.avatarUrl
    ? `${API_URL}/users/profile/avatar/${user.avatarUrl.split('?')[0]}`
    : null;

  useEffect(() => {
    const fetchDocs = async () => {
      try {
        const docs = await documentService.getAll();
        setAllDocs(docs);
      } catch (err) {
        console.error("Erreur palette:", err);
      }
    };
    fetchDocs();
  }, []);

  const suggestions = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return allDocs.filter(doc =>
      doc.originalName?.toLowerCase().includes(searchQuery.toLowerCase())
    ).slice(0, 5);
  }, [searchQuery, allDocs]);

  const handleSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (searchQuery.trim() !== "") {
      setShowPalette(false);
      navigate(`/documents?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) setOpenProfile(false);
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) setShowPalette(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-50 flex items-center justify-between border-b bg-white/90 backdrop-blur-sm px-8 py-3">

      {/* Barre de Recherche */}
      <div className="flex-1 max-w-2xl relative" ref={searchRef}>
        <form onSubmit={handleSearch} className="relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-slate-900 transition-colors" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setShowPalette(true)}
            onChange={(e) => { setSearchQuery(e.target.value); setShowPalette(true); }}
            placeholder="Rechercher un document ou un dossier..."
            className="w-full pl-11 pr-10 h-11 bg-slate-100/50 border-none rounded-xl focus:bg-white focus:ring-2 focus:ring-slate-100 transition-all outline-none text-sm font-medium"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-200 rounded-md transition-colors"
            >
              <X className="w-3.5 h-3.5 text-slate-500" />
            </button>
          )}
        </form>

        {showPalette && suggestions.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-100 rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-2">
              <p className="px-3 py-2 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Résultats suggérés</p>
              {suggestions.map((doc) => (
                <div
                  key={doc.id}
                  onClick={() => {
                    setSearchQuery(doc.originalName || "");
                    setShowPalette(false);
                    navigate(`/documents?search=${encodeURIComponent(doc.originalName || "")}`);
                  }}
                  className="flex items-center gap-4 px-4 py-3 hover:bg-slate-50 cursor-pointer rounded-lg transition-colors group"
                >
                  <FileText className="w-4 h-4 text-slate-400 group-hover:text-slate-900" />
                  <span className="text-sm font-bold text-slate-700 truncate">{doc.originalName}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Actions Droite */}
      <div className="flex items-center gap-4 ml-8">
        <button
          onClick={() => navigate("/upload")}
          className="flex items-center gap-2 bg-slate-900 text-white px-5 py-2.5 rounded-xl hover:bg-slate-800 transition-all active:scale-95 shadow-lg shadow-slate-200"
        >
          <Plus className="w-4 h-4" />
          <span className="text-sm font-bold tracking-tight hidden md:block">Ajouter</span>
        </button>

        <div className="h-6 w-px bg-slate-200 mx-2" />

        <button className="p-2 text-slate-500 hover:text-slate-900 transition-colors relative">
          <Bell className="w-5 h-5" />
          <span className="absolute top-2.5 right-2.5 w-1.5 h-1.5 bg-slate-900 rounded-full border-2 border-white" />
        </button>

        {/* Profil Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            className={cn(
              "flex items-center gap-3 p-1 rounded-full transition-all",
              openProfile ? "bg-slate-100" : "hover:bg-slate-50"
            )}
            onClick={() => setOpenProfile(!openProfile)}
          >
            {/* Avatar ou initiale */}
            <div className="w-9 h-9 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs border-2 border-white shadow-sm overflow-hidden">
              {avatarUrl && !avatarError ? (
                <img
                  src={avatarUrl}
                  alt={user?.name}
                  className="w-full h-full object-cover"
                  onError={() => setAvatarError(true)}
                />
              ) : (
                userInitial
              )}
            </div>
            <ChevronDown className={cn("w-4 h-4 text-slate-400 transition-transform", openProfile && "rotate-180")} />
          </button>

          {openProfile && (
            <div className="absolute right-0 mt-3 w-64 bg-white border border-slate-100 rounded-xl shadow-2xl py-2 z-50 animate-in fade-in slide-in-from-top-2">
              <div className="px-5 py-4 border-b border-slate-50 mb-1 flex items-center gap-3">
                {/* Mini avatar dans le dropdown */}
                <div className="w-10 h-10 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden">
                  {avatarUrl && !avatarError ? (
                    <img src={avatarUrl} alt={user?.name} className="w-full h-full object-cover" />
                  ) : (
                    userInitial
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{user?.name}</p>
                  <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                </div>
              </div>

              <div className="px-2">
                <button
                  onClick={() => { navigate("/profile"); setOpenProfile(false); }}
                  className="w-full text-left px-4 py-3 rounded-lg hover:bg-slate-50 flex items-center gap-3 text-sm text-slate-600 font-medium transition-colors"
                >
                  <User className="w-4 h-4 text-slate-400" /> Mon Profil
                </button>
              </div>

              <div className="border-t border-slate-50 my-2 mx-4" />

              <div className="px-2">
                <button
                  onClick={() => { setOpenProfile(false); authService.logout(); navigate("/login"); }}
                  className="w-full text-left px-4 py-3 rounded-lg hover:bg-rose-50 flex items-center gap-3 text-sm text-rose-600 font-bold transition-colors"
                >
                  <LogOut className="w-4 h-4" /> Déconnexion
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}