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
import Archives from "./pages/Archives";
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
import { DepartmentsPage } from './pages/DepartmentsPage';
import SubscriptionsPage from "./pages/SubscriptionsPage";

// 💬 Nouvelle page de Chat
import ChatPage from "./pages/ChatPage"; // Assure-toi de créer ce fichier

// Services
import { authService } from "@/services/authService";

const queryClient = new QueryClient();

// Layout principal
const MainLayout = () => {
  const token = authService.getToken();

  if (!token) return <Navigate to="/login" replace />;

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 h-full">
        <Topbar />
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
              
              {/* Documents & Espaces */}
              <Route path="/documents" element={<Documents />} />
              <Route path="/documents/:id" element={<DocumentDetail />} />
              <Route path="/private-space" element={<PrivateSpace />} />
              <Route path="/archives" element={<Archives />} />
              <Route path="/trash" element={<Trash />} />
              
              {/* Catégories & Départements */}
              <Route path="/categories" element={<Categories />} />
              <Route path="/categories/:id" element={<CategoryDetail />} />
              <Route path="/departments" element={<DepartmentsPage />} />
              
              {/* Actions & Admin */}
              <Route path="/upload" element={<Upload />} />
              <Route path="/users" element={<Users />} />
              <Route path="/roles" element={<Roles />} />
              <Route path="/audit" element={<Audit />} />
              <Route path="/add-company" element={<AddCompany />} />
              
              {/* 💬 ROUTE CHAT (Celle que tu voulais) */}
              <Route path="/chat" element={<ChatPage />} />

              {/* Paramètres & Profil */}
              <Route path="/settings" element={<Settings />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/subscriptions" element={<SubscriptionsPage />} />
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