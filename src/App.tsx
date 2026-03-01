import React, { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// UI
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

// Layout
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";

// Pages — Commun
import Dashboard from "./pages/Dashboard";
import Documents from "./pages/Documents";
import DocumentDetail from "./pages/DocumentDetail";
import PrivateSpace from "./pages/PrivateSpace";
import Archives from "./pages/Archives";
import Categories from "./pages/Categories";
import CategoryDetail from "./pages/CategoryDetail";
import Upload from "./pages/Upload";
import UploadPage from "./pages/UploadPage";
import Trash from "./pages/Trash";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import ChatPage from "./pages/ChatPage";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import SubscriptionHistoryPage from "./pages/SubscriptionHistoryPage";

// Pages — Admin / Manager
import Users from "./pages/Users";
import { DepartmentsPage } from "./pages/DepartmentsPage";
import Roles from "./pages/Roles";
import Audit from "./pages/Audit";
import SubscriptionsPage from "./pages/SubscriptionsPage";
import PlansManagement from "./pages/PlansManagement";

// Pages — Super Admin
import AddCompany from "./pages/AddCompany";
import Entreprises from "./pages/Entreprises";

// Services
import { authService } from "@/services/authService";

/* ─── QUERY CLIENT ─────────────────────────────────────────── */

const queryClient = new QueryClient();

/* ─── HELPERS AUTH ─────────────────────────────────────────── */

const getUserRole = (): string => {
  try {
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const roleStr = typeof user?.role === "object" ? user.role.name : user.role;
    return (roleStr || "").toUpperCase();
  } catch {
    return "";
  }
};

/* ─── RÔLES ────────────────────────────────────────────────── */

const ROLES = {
  SUPER_ADMIN:   ["SUPERADMIN", "SUPER_ADMIN"],
  FULL_ADMIN:    ["ADMIN", "SUPERADMIN", "SUPER_ADMIN"],
  ADMIN_MANAGER: ["ADMIN", "SUPERADMIN", "SUPER_ADMIN", "MANAGER"],
  ALL_STAFF:     ["ADMIN", "SUPERADMIN", "SUPER_ADMIN", "MANAGER", "USER"],
};

/* ─── COMPOSANTS DE ROUTING ────────────────────────────────── */

const ProtectedRoute = ({
  children,
  allowedRoles,
}: {
  children: JSX.Element;
  allowedRoles?: string[];
}) => {
  const token = authService.getToken();
  const role = getUserRole();

  if (!token) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(role)) return <Navigate to="/" replace />;

  return children;
};

const HomeRedirect = () => {
  const role = getUserRole();
  return ROLES.FULL_ADMIN.includes(role)
    ? <Dashboard />
    : <Navigate to="/upload" replace />;
};

const MainLayout = () => {
  if (!authService.getToken()) return <Navigate to="/login" replace />;

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0 h-full">
        <Topbar />
        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

/* ─── APP ──────────────────────────────────────────────────── */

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

            {/* Public */}
            <Route path="/login" element={<Login onLogin={refreshAuth} />} />

            {/* App avec layout */}
            <Route element={<MainLayout />}>

              {/* ── Accueil ─────────────────────────────────── */}
              <Route path="/" element={<HomeRedirect />} />

              {/* ── Tous les utilisateurs connectés ─────────── */}
              <Route path="/upload"               element={<Upload />} />
              <Route path="/upload-multi"          element={<UploadPage />} />
              <Route path="/documents"            element={<Documents />} />
              <Route path="/documents/:id"        element={<DocumentDetail />} />
              <Route path="/archives"             element={<Archives />} />
              <Route path="/trash"                element={<Trash />} />
              <Route path="/categories"           element={<Categories />} />
              <Route path="/categories/:id"       element={<CategoryDetail />} />
              <Route path="/private-space"        element={<PrivateSpace />} />
              <Route path="/chat"                 element={<ChatPage />} />
              <Route path="/profile"              element={<Profile />} />
              <Route path="/settings"             element={<Settings />} />
              <Route path="/subscription-history" element={<SubscriptionHistoryPage />} />

              {/* ── Admin & Manager ──────────────────────────── */}
              <Route path="/users" element={
                <ProtectedRoute allowedRoles={ROLES.ADMIN_MANAGER}>
                  <Users />
                </ProtectedRoute>
              } />
              <Route path="/departments" element={
                <ProtectedRoute allowedRoles={ROLES.ADMIN_MANAGER}>
                  <DepartmentsPage />
                </ProtectedRoute>
              } />

              {/* ── Admin ────────────────────────────────────── */}
              <Route path="/roles" element={
                <ProtectedRoute allowedRoles={ROLES.FULL_ADMIN}>
                  <Roles />
                </ProtectedRoute>
              } />
              <Route path="/audit" element={
                <ProtectedRoute allowedRoles={ROLES.FULL_ADMIN}>
                  <Audit />
                </ProtectedRoute>
              } />
              <Route path="/subscriptions" element={
                <ProtectedRoute allowedRoles={ROLES.FULL_ADMIN}>
                  <SubscriptionsPage />
                </ProtectedRoute>
              } />
              <Route path="/plans-config" element={
                <ProtectedRoute allowedRoles={ROLES.FULL_ADMIN}>
                  <PlansManagement />
                </ProtectedRoute>
              } />
              <Route path="/add-company" element={
                <ProtectedRoute allowedRoles={ROLES.FULL_ADMIN}>
                  <AddCompany />
                </ProtectedRoute>
              } />

              {/* ── Super Admin uniquement ───────────────────── */}
              <Route path="/entreprises" element={
                <ProtectedRoute allowedRoles={ROLES.SUPER_ADMIN}>
                  <Entreprises />
                </ProtectedRoute>
              } />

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