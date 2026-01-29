import { useState, useRef, useEffect, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Bell, Search, User, LogOut, Settings, Plus, MessageSquare, X, FileText, ChevronDown } from "lucide-react";
import { authService } from "@/services/authService";
import { documentService, Document } from "@/services/document.service";
import { cn } from "@/lib/utils";

export function Topbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [openProfile, setOpenProfile] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [allDocs, setAllDocs] = useState<Document[]>([]);
  const [showPalette, setShowPalette] = useState(false);
  
  const profileRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const user = authService.getUser();
  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : "?";

  useEffect(() => {
    const fetchDocs = async () => {
      try {
        const docs = await documentService.getAll();
        setAllDocs(docs);
      } catch (err) {
        console.error("Erreur chargement palette:", err);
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
    <header className="sticky top-0 z-50 flex items-center justify-between border-b bg-white/80 backdrop-blur-md px-6 py-2 shadow-sm">
      
      {/* 🔍 Barre de Recherche */}
      <div className="flex-1 max-w-xl relative" ref={searchRef}>
        <form onSubmit={handleSearch} className="relative group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setShowPalette(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setShowPalette(true);
            }}
            placeholder="Rechercher un document..."
            className="w-full pl-10 pr-10 h-10 border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all outline-none text-sm"
          />
          {searchQuery && (
            <button 
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 hover:bg-slate-200 rounded-full transition-colors"
            >
              <X className="w-3.5 h-3.5 text-slate-500" />
            </button>
          )}
        </form>

        {/* 🎨 Palette de résultats */}
        {showPalette && suggestions.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-slate-100 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-2">
              <p className="px-3 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Documents correspondants</p>
              {suggestions.map((doc) => (
                <div 
                  key={doc.id}
                  onClick={() => {
                    setSearchQuery(doc.originalName || "");
                    setShowPalette(false);
                    navigate(`/documents?search=${encodeURIComponent(doc.originalName || "")}`);
                  }}
                  className="flex items-center gap-3 px-3 py-2.5 hover:bg-blue-50 cursor-pointer rounded-xl transition-all group"
                >
                  <div className="p-2 bg-slate-100 rounded-lg group-hover:bg-blue-100 transition-colors">
                    <FileText className="w-4 h-4 text-slate-500 group-hover:text-blue-600" />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-medium text-slate-700 truncate">{doc.originalName}</span>
                    <span className="text-[10px] text-slate-400">Cliquez pour filtrer</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 🔹 Actions Droite */}
      <div className="flex items-center gap-2 ml-4">
        <button 
          onClick={() => navigate("/upload")}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 transition-all shadow-sm hover:shadow-blue-200 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span className="text-sm font-semibold hidden md:block">Upload</span>
        </button>

        <div className="h-6 w-px bg-slate-200 mx-2" />

        <button className="p-2 text-slate-600 hover:bg-slate-100 rounded-full transition-colors relative">
          <Bell className="w-5 h-5" />
          <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 border-2 border-white rounded-full"></span>
        </button>

        {/* 👤 Profil Dropdown */}
        <div className="relative ml-1" ref={profileRef}>
          <button 
            className={cn(
              "flex items-center gap-2 p-1 pr-2 rounded-full transition-all border border-transparent",
              openProfile ? "bg-slate-100 border-slate-200" : "hover:bg-slate-50"
            )}
            onClick={() => setOpenProfile(!openProfile)}
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 text-white flex items-center justify-center font-bold text-sm shadow-sm">
              {userInitial}
            </div>
            <ChevronDown className={cn("w-4 h-4 text-slate-400 transition-transform duration-200", openProfile && "rotate-180")} />
          </button>

          {openProfile && (
            <div className="absolute right-0 mt-3 w-64 bg-white border border-slate-100 rounded-2xl shadow-2xl py-2 z-50 animate-in fade-in slide-in-from-top-2">
              <div className="px-4 py-3 border-b border-slate-50 mb-1">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Compte</p>
                <p className="text-sm font-bold text-slate-800 truncate">{user?.name || "Utilisateur"}</p>
                <p className="text-[10px] text-slate-500 truncate">{user?.email || "Connecté"}</p>
              </div>

              <div className="px-2 space-y-0.5">
                <button 
                  onClick={() => { navigate("/profile"); setOpenProfile(false); }} 
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-50 flex items-center gap-3 text-sm text-slate-600 transition-colors"
                >
                  <User className="w-4 h-4 text-slate-400" /> Mon Profil
                </button>
                
                
              </div>

              <div className="border-t border-slate-50 my-2 mx-2" />

              <div className="px-2">
                <button 
                  onClick={() => {
                    setOpenProfile(false);
                    authService.logout();
                    navigate("/login");
                  }} 
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-red-50 flex items-center gap-3 text-sm text-red-600 font-medium transition-colors"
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