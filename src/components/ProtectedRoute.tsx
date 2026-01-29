import { Navigate, useLocation } from "react-router-dom";
import { authService } from "@/services/authService";

interface ProtectedRouteProps {
  children: JSX.Element;
  allowedRoles?: string[]; // Optionnel : si vide, tout utilisateur connecté passe
}

const ProtectedRoute = ({ children, allowedRoles }: ProtectedRouteProps) => {
  const location = useLocation();
  const token = authService.getToken();
  
  // 1. Vérifier si l'utilisateur est connecté
  if (!token) {
    // On redirige vers login en gardant en mémoire la page qu'il essayait d'atteindre
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 2. Vérifier le rôle (si des rôles sont spécifiés)
  if (allowedRoles) {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      // Gestion du format de rôle (String ou Objet)
      const userRole = (typeof user?.role === 'object' ? user.role.name : user.role || "").toUpperCase();

      if (!allowedRoles.includes(userRole)) {
        // Si le rôle n'est pas autorisé, on renvoie à l'accueil
        return <Navigate to="/" replace />;
      }
    } catch (error) {
      return <Navigate to="/login" replace />;
    }
  }

  // Si tout est OK, on affiche la page demandée
  return children;
};

export default ProtectedRoute;