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
import PrivateSpace from "./pages/PrivateSpace.tsx"; // ✅ Import de la page Espace Privé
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

const ProtectedLayout = ({ loggedIn }: { loggedIn: boolean }) => {
  const token = authService.getToken();
  
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="flex min-h-screen w-full">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar />
        <main className="flex-1 bg-background p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

const App = () => {
  const [loggedIn, setLoggedIn] = useState(!!authService.getToken());

  const refreshAuth = () => setLoggedIn(!!authService.getToken());

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login onLogin={refreshAuth} />} />

            <Route element={<ProtectedLayout loggedIn={loggedIn} />}>
              <Route path="/" element={<Dashboard />} />
              
              {/* 📂 Routes Documents & Espace Privé */}
              <Route path="/documents" element={<Documents />} />
              <Route path="/documents/:id" element={<DocumentDetail />} />
              <Route path="/private-space" element={<PrivateSpace />} /> {/* ✅ Nouvelle route Espace Privé */}
              <Route path="/trash" element={<Trash />} /> 
              
              {/* 📂 Routes Catégories */}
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

            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;