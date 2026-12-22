import { describe, expect, it } from "vitest";
import { getCurrentRole, hasAnyRole, isSuperAdminRole, normalizeRole, ROLE_GROUPS } from "../roles";

describe("normalizeRole", () => {
  it.each([
    ["admin", "ADMIN"],
    [" manager ", "MANAGER"],
    ["super admin", "SUPER_ADMIN"],
    ["super-admin", "SUPER_ADMIN"],
    ["SuperAdmin", "SUPER_ADMIN"],
    ["SUPERADMIN", "SUPER_ADMIN"],
  ])("%s → %s", (input, expected) => {
    expect(normalizeRole(input)).toBe(expected);
  });

  it("accepte un objet { name }", () => {
    expect(normalizeRole({ name: "user" })).toBe("USER");
  });

  it("renvoie une chaîne vide pour une valeur inconnue", () => {
    expect(normalizeRole(null)).toBe("");
    expect(normalizeRole(42)).toBe("");
    expect(normalizeRole({})).toBe("");
  });
});

describe("hasAnyRole", () => {
  it("vérifie l'appartenance après normalisation", () => {
    expect(hasAnyRole("admin", ROLE_GROUPS.FULL_ADMIN)).toBe(true);
    expect(hasAnyRole("MANAGER", ROLE_GROUPS.FULL_ADMIN)).toBe(false);
    expect(hasAnyRole("super admin", ROLE_GROUPS.SUPER_ADMIN)).toBe(true);
  });

  it("refuse un rôle vide", () => {
    expect(hasAnyRole("", ROLE_GROUPS.ALL_STAFF)).toBe(false);
  });

  it("réserve la gestion des abonnements au super admin", () => {
    expect(hasAnyRole("ADMIN", ROLE_GROUPS.SUPER_ADMIN)).toBe(false);
  });
});

describe("getCurrentRole / isSuperAdminRole", () => {
  it("lit le rôle de l'utilisateur connecté", () => {
    localStorage.setItem("user", JSON.stringify({ id: "1", role: { name: "Super Admin" } }));
    expect(getCurrentRole()).toBe("SUPER_ADMIN");
    expect(isSuperAdminRole(getCurrentRole())).toBe(true);
  });

  it("renvoie une chaîne vide sans session", () => {
    expect(getCurrentRole()).toBe("");
  });
});
