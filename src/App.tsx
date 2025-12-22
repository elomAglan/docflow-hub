import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import Dashboard from "./pages/Dashboard";
import Documents from "./pages/Documents";
import DocumentDetail from "./pages/DocumentDetail";
import Upload from "./pages/Upload";
import Search from "./pages/Search";
import Users from "./pages/Users";
import Roles from "./pages/Roles";
import Audit from "./pages/Audit";
import Settings from "./pages/Settings";
import Profile from "./pages/Profile"; 
import AddCompany from "./pages/AddCompany"; 
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import { useState } from "react";
import { authService } from "@/services/authService";

const queryClient = new QueryClient();

// 🔹 Composant qui protège les routes privées
const PrivateRoute = ({ children }: { children: JSX.Element }) => {
  const token = authService.getToken(); // vérifie via le service
  return token ? children : <Navigate to="/login" replace />;
};

const App = () => {
  const [loggedIn, setLoggedIn] = useState(!!authService.getToken());

  // Fonction pour rafraîchir l'état après login/logout
  const refreshAuth = () => setLoggedIn(!!authService.getToken());

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <div className="flex min-h-screen w-full">
            {loggedIn && <Sidebar />}
            <div className="flex-1 flex flex-col min-w-0">
              {loggedIn && <Topbar />}
              <main className="flex-1 bg-background">
                <Routes>
                  {/* Route publique */}
                  <Route path="/login" element={<Login onLogin={refreshAuth} />} />

                  {/* Routes privées */}
                  <Route
                    path="/"
                    element={
                      <PrivateRoute>
                        <Dashboard />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/documents"
                    element={
                      <PrivateRoute>
                        <Documents />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/documents/:id"
                    element={
                      <PrivateRoute>
                        <DocumentDetail />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/upload"
                    element={
                      <PrivateRoute>
                        <Upload />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/search"
                    element={
                      <PrivateRoute>
                        <Search />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/users"
                    element={
                      <PrivateRoute>
                        <Users />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/roles"
                    element={
                      <PrivateRoute>
                        <Roles />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/audit"
                    element={
                      <PrivateRoute>
                        <Audit />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/settings"
                    element={
                      <PrivateRoute>
                        <Settings />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/profile"
                    element={
                      <PrivateRoute>
                        <Profile />
                      </PrivateRoute>
                    }
                  />
                  <Route
                    path="/add-company"
                    element={
                      <PrivateRoute>
                        <AddCompany />
                      </PrivateRoute>
                    }
                  />

                  {/* Catch-all */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </main>
            </div>
          </div>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
