import { describe, expect, it } from "vitest";
import type { User } from "@/services/authService";
import { clearSession, getStoredUser, getToken, setSession, TOKEN_KEY, updateStoredUser, USER_KEY } from "../session";

const user = { id: "u1", name: "Ada", email: "ada@example.com", role: "ADMIN" } as unknown as User;

describe("session", () => {
  it("enregistre puis relit le jeton et l'utilisateur", () => {
    setSession("jwt", user);
    expect(getToken()).toBe("jwt");
    expect(getStoredUser()).toEqual(user);
  });

  it("migre l'ancien nom de jeton access_token", () => {
    localStorage.setItem("access_token", "old");
    expect(getToken()).toBe("old");
    expect(localStorage.getItem(TOKEN_KEY)).toBe("old");
    expect(localStorage.getItem("access_token")).toBeNull();
  });

  it("supprime un utilisateur stocké illisible", () => {
    localStorage.setItem(USER_KEY, "{pas du json");
    expect(getStoredUser()).toBeNull();
    expect(localStorage.getItem(USER_KEY)).toBeNull();
  });

  it("rejette un objet sans id", () => {
    localStorage.setItem(USER_KEY, JSON.stringify({ name: "x" }));
    expect(getStoredUser()).toBeNull();
  });

  it("met à jour partiellement l'utilisateur", () => {
    setSession("jwt", user);
    updateStoredUser({ name: "Grace" } as Partial<User>);
    expect(getStoredUser()).toMatchObject({ id: "u1", name: "Grace" });
  });

  it("clearSession efface tout", () => {
    setSession("jwt", user);
    localStorage.setItem("access_token", "old");
    clearSession();
    expect(getToken()).toBeNull();
    expect(getStoredUser()).toBeNull();
  });
});
