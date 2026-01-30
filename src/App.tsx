import React, { useState } from "react";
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
import SubscriptionHistoryPage from "./pages/SubscriptionHistoryPage";
import ChatPage from "./pages/ChatPage";

// 🚀 IMPORTATION AJOUTÉE POUR CORRIGER L'ERREUR
import PlansManagement from "./pages/PlansManagement"; 

// Services
import { authService } from "@/services/authService";

const queryClient = new QueryClient();

/**
 * UTILS: Récupération du rôle utilisateur
 */
const getUserRole = () => {
  try {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const roleStr = typeof user?.role === 'object' ? user.role.name : user.role;
    return (roleStr || "").toUpperCase();
  } catch { return ""; }
};

/**
 * 🛡️ COMPOSANT PROTECTED ROUTE
 */
const ProtectedRoute = ({ children, allowedRoles }: { children: JSX.Element, allowedRoles?: string[] }) => {
  const token = authService.getToken();
  const role = getUserRole();

  if (!token) return <Navigate to="/login" replace />;
  
  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

/**
 * 🏠 REDIRECTION ACCUEIL
 */
const HomeRedirect = () => {
  const role = getUserRole();
  const isFullAdmin = ["ADMIN", "SUPERADMIN", "SUPER_ADMIN"].includes(role);
  return isFullAdmin ? <Dashboard /> : <Navigate to="/upload" replace />;
};

/**
 * 🔒 Layout principal
 */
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

  const FULL_ACCESS = ["ADMIN", "SUPERADMIN", "SUPER_ADMIN"];
  const ADMIN_MANAGER_ROLES = ["ADMIN", "SUPERADMIN", "SUPER_ADMIN", "MANAGER"];

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login onLogin={refreshAuth} />} />

            <Route element={<MainLayout />}>
              <Route path="/" element={<HomeRedirect />} />
              
              {/* 🟢 ROUTES ACCESSIBLES À TOUS */}
              <Route path="/upload" element={<Upload />} />
              <Route path="/documents" element={<Documents />} />
              <Route path="/documents/:id" element={<DocumentDetail />} />
              <Route path="/archives" element={<Archives />} />
              <Route path="/trash" element={<Trash />} />
              <Route path="/categories" element={<Categories />} />
              <Route path="/categories/:id" element={<CategoryDetail />} />
              <Route path="/chat" element={<ChatPage />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/private-space" element={<PrivateSpace />} />
              <Route path="/subscription-history" element={<SubscriptionHistoryPage />} />

              {/* 🛡️ ACCÈS ADMIN + MANAGER */}
              <Route path="/users" element={
                <ProtectedRoute allowedRoles={ADMIN_MANAGER_ROLES}><Users /></ProtectedRoute>
              } />
              <Route path="/departments" element={
                <ProtectedRoute allowedRoles={ADMIN_MANAGER_ROLES}><DepartmentsPage /></ProtectedRoute>
              } />

              {/* 🛡️ ACCÈS ADMIN + SUPERADMIN */}
              <Route path="/subscriptions" element={
                <ProtectedRoute allowedRoles={FULL_ACCESS}><SubscriptionsPage /></ProtectedRoute>
              } />

              {/* ✅ LA ROUTE QUI CAUSAIT L'ERREUR EST MAINTENANT FONCTIONNELLE */}
              <Route path="/plans-config" element={
                <ProtectedRoute allowedRoles={FULL_ACCESS}>
                  <PlansManagement />
                </ProtectedRoute>
              } />

              <Route path="/add-company" element={
                <ProtectedRoute allowedRoles={FULL_ACCESS}><AddCompany /></ProtectedRoute>
              } />
              <Route path="/audit" element={
                <ProtectedRoute allowedRoles={FULL_ACCESS}><Audit /></ProtectedRoute>
              } />
              <Route path="/roles" element={
                <ProtectedRoute allowedRoles={FULL_ACCESS}><Roles /></ProtectedRoute>
              } />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;