import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";
import ProtectedRoute from "../ProtectedRoute";
import { ROLE_GROUPS } from "@/lib/roles";

function LoginProbe() {
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;
  return <p>login depuis {from}</p>;
}

function renderAt(path: string, allowedRoles?: readonly string[]) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<LoginProbe />} />
        <Route path="/" element={<p>accueil</p>} />
        <Route
          path="/secret"
          element={
            <ProtectedRoute allowedRoles={allowedRoles}>
              <p>contenu protégé</p>
            </ProtectedRoute>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

function login(role: string) {
  localStorage.setItem("token", "jwt");
  localStorage.setItem("user", JSON.stringify({ id: "1", role }));
}

describe("ProtectedRoute", () => {
  it("redirige vers /login en mémorisant la page demandée", () => {
    renderAt("/secret?x=1");
    expect(screen.getByText("login depuis /secret?x=1")).toBeInTheDocument();
  });

  it("affiche la page pour un utilisateur connecté", () => {
    login("USER");
    renderAt("/secret");
    expect(screen.getByText("contenu protégé")).toBeInTheDocument();
  });

  it("renvoie à l'accueil si le rôle n'est pas autorisé", () => {
    login("ADMIN");
    renderAt("/secret", ROLE_GROUPS.SUPER_ADMIN);
    expect(screen.getByText("accueil")).toBeInTheDocument();
  });

  it("autorise le rôle attendu", () => {
    login("super admin");
    renderAt("/secret", ROLE_GROUPS.SUPER_ADMIN);
    expect(screen.getByText("contenu protégé")).toBeInTheDocument();
  });
});
