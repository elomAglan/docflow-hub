import { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// UI Components
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

// Layout Components
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";

// Pages
import Dashboard from "./pages/Dashboard";
import Documents from "./pages/Documents";
import DocumentDetail from "./pages/DocumentDetail";
import PrivateSpace from "./pages/PrivateSpace"; 
import Archives from "./pages/Archives"; // 🔹 Ajout de l'import Archives
import Categories from "./pages/Categories";
import CategoryDetail from "./pages/CategoryDetail";
import Upload from "./pages/Upload";
import Users from "./pages/Users";
import Roles from "./pages/Roles";
import Audit from "./pages/Audit";
import Settings from "./pages/Settings";
import Profile from "./pages/Profile";
import AddCompany from "./pages/AddCompany";
import Login from "./pages/Login";
import Trash from "./pages/Trash"; 
import NotFound from "./pages/NotFound";

// Services
import { authService } from "@/services/authService";

const queryClient = new QueryClient();

// 🔹 Layout principal (Sidebar + Topbar + Contenu)
const MainLayout = () => {
  const token = authService.getToken();

  // Redirection vers login si non connecté
  if (!token) return <Navigate to="/login" replace />;

  return (
    // ⚠️ CHANGEMENT ICI : h-screen et overflow-hidden pour bloquer le scroll global du navigateur
    // Cela permet à tes tableaux (Documents, Archives) de gérer leur propre scroll interne.
    <div className="flex h-screen w-full overflow-hidden bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 h-full">
        <Topbar />
        {/* 
            ⚠️ J'ai retiré 'p-6' ici car tes pages (Documents, Archives) ont déjà leur propre padding.
            Cela évite les doubles marges et assure que le layout prend toute la hauteur.
            Si d'autres pages (ex: Dashboard) ont besoin de marge, ajoute 'p-6' directement dans ces pages.
        */}
        <main className="flex-1 overflow-auto"> 
          <Outlet />
        </main>
      </div>
    </div>
  );
};

const App = () => {
  const [, setLoggedIn] = useState(!!authService.getToken());
  const refreshAuth = () => setLoggedIn(!!authService.getToken());

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            {/* Route Publique */}
            <Route path="/login" element={<Login onLogin={refreshAuth} />} />

            {/* Routes Privées regroupées sous MainLayout */}
            <Route element={<MainLayout />}>
              <Route path="/" element={<Dashboard />} />
              
              <Route path="/documents" element={<Documents />} />
              <Route path="/documents/:id" element={<DocumentDetail />} />
              
              <Route path="/archives" element={<Archives />} /> {/* 🔹 Nouvelle Route */}
              <Route path="/private-space" element={<PrivateSpace />} />
              <Route path="/trash" element={<Trash />} />
              
              <Route path="/categories" element={<Categories />} />
              <Route path="/categories/:id" element={<CategoryDetail />} />
              
              <Route path="/upload" element={<Upload />} />
              <Route path="/users" element={<Users />} />
              <Route path="/roles" element={<Roles />} />
              <Route path="/audit" element={<Audit />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/add-company" element={<AddCompany />} />
            </Route>

            {/* 404 */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;