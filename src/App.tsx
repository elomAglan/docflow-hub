import { lazy, Suspense, type ComponentType } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";

import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import ProtectedRoute from "@/components/ProtectedRoute";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { getToken } from "@/lib/session";
import { getCurrentRole, hasAnyRole, ROLE_GROUPS } from "@/lib/roles";

/* ─── PAGES (chargées à la demande) ─────────────────────────── */

const page = (loader: () => Promise<{ default: ComponentType }>) => lazy(loader);

const Login = page(() => import("./pages/Login"));
const NotFound = page(() => import("./pages/NotFound"));
const Dashboard = page(() => import("./pages/Dashboard"));
const Documents = page(() => import("./pages/Documents"));
const DocumentDetail = page(() => import("./pages/DocumentDetail"));
const PrivateSpace = page(() => import("./pages/PrivateSpace"));
const Archives = page(() => import("./pages/Archives"));
const Categories = page(() => import("./pages/Categories"));
const CategoryDetail = page(() => import("./pages/CategoryDetail"));
const Upload = page(() => import("./pages/Upload"));
const UploadPage = page(() => import("./pages/UploadPage"));
const Trash = page(() => import("./pages/Trash"));
const Profile = page(() => import("./pages/Profile"));
const Settings = page(() => import("./pages/Settings"));
const ChatPage = page(() => import("./pages/ChatPage"));
const SubscriptionHistoryPage = page(() => import("./pages/SubscriptionHistoryPage"));
const Users = page(() => import("./pages/Users"));
const DepartmentsPage = page(() => import("./pages/DepartmentsPage").then((m) => ({ default: m.DepartmentsPage })));
const Roles = page(() => import("./pages/Roles"));
const Audit = page(() => import("./pages/Audit"));
const SubscriptionsPage = page(() => import("./pages/SubscriptionsPage"));
const PlansManagement = page(() => import("./pages/PlansManagement"));
const AddCompany = page(() => import("./pages/AddCompany"));
const Entreprises = page(() => import("./pages/Entreprises"));

/* ─── INFRA ─────────────────────────────────────────────────── */

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

const PageLoader = () => (
  <div className="flex h-full min-h-[50vh] w-full items-center justify-center text-slate-400" role="status">
    <Loader2 className="h-6 w-6 animate-spin" aria-hidden />
    <span className="sr-only">Chargement…</span>
  </div>
);

/** Accueil : tableau de bord pour les admins, téléversement pour les autres. */
const HomeRedirect = () =>
  hasAnyRole(getCurrentRole(), ROLE_GROUPS.FULL_ADMIN) ? <Dashboard /> : <Navigate to="/upload" replace />;

/** Mise en page de l'application connectée. */
const MainLayout = () => {
  const location = useLocation();
  if (!getToken()) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }
  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50">
      <Sidebar />
      <div className="flex h-full min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="flex-1 overflow-auto">
          <ErrorBoundary resetKey={location.pathname}>
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
};

const guard = (element: JSX.Element, roles: readonly string[]) => (
  <ProtectedRoute allowedRoles={roles}>{element}</ProtectedRoute>
);

/* ─── APP ───────────────────────────────────────────────────── */

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/login" element={<Login />} />

            <Route element={<MainLayout />}>
              <Route path="/" element={<HomeRedirect />} />

              {/* Tous les utilisateurs connectés */}
              <Route path="/upload" element={<Upload />} />
              <Route path="/upload-multi" element={<UploadPage />} />
              <Route path="/documents" element={<Documents />} />
              <Route path="/documents/:id" element={<DocumentDetail />} />
              <Route path="/archives" element={<Archives />} />
              <Route path="/trash" element={<Trash />} />
              <Route path="/categories" element={<Categories />} />
              <Route path="/categories/:id" element={<CategoryDetail />} />
              <Route path="/private-space" element={<PrivateSpace />} />
              <Route path="/chat" element={<ChatPage />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/subscription-history" element={<SubscriptionHistoryPage />} />

              {/* Admin & Manager */}
              <Route path="/users" element={guard(<Users />, ROLE_GROUPS.ADMIN_MANAGER)} />
              <Route path="/departments" element={guard(<DepartmentsPage />, ROLE_GROUPS.ADMIN_MANAGER)} />

              {/* Admin d'entreprise */}
              <Route path="/roles" element={guard(<Roles />, ROLE_GROUPS.FULL_ADMIN)} />
              <Route path="/audit" element={guard(<Audit />, ROLE_GROUPS.FULL_ADMIN)} />

              {/* Super Admin (plateforme) */}
              <Route path="/subscriptions" element={guard(<SubscriptionsPage />, ROLE_GROUPS.SUPER_ADMIN)} />
              <Route path="/plans-config" element={guard(<PlansManagement />, ROLE_GROUPS.SUPER_ADMIN)} />
              <Route path="/add-company" element={guard(<AddCompany />, ROLE_GROUPS.SUPER_ADMIN)} />
              <Route path="/entreprises" element={guard(<Entreprises />, ROLE_GROUPS.SUPER_ADMIN)} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
