import { Navigate, useLocation } from "react-router-dom";
import { getToken } from "@/lib/session";
import { getCurrentRole, hasAnyRole } from "@/lib/roles";

interface ProtectedRouteProps {
  children: JSX.Element;
  /** Rôles autorisés. Sans valeur : tout utilisateur connecté. */
  allowedRoles?: readonly string[];
}

/**
 * Garde d'interface : masque les pages selon la session et le rôle.
 * La sécurité réelle est assurée par l'API, qui vérifie chaque requête.
 */
export default function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const location = useLocation();

  if (!getToken()) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }
  if (allowedRoles && !hasAnyRole(getCurrentRole(), allowedRoles)) {
    return <Navigate to="/" replace />;
  }
  return children;
}
