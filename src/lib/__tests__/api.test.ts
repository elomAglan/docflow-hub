import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";
import { api, apiUrl, avatarSrc, filenameFromDisposition, getErrorMessage } from "../api";
import { getToken, setSession } from "../session";
import type { User } from "@/services/authService";

type Handler<T> = { fulfilled: (value: T) => T | Promise<T>; rejected: (error: unknown) => unknown };
type HandlerList<T> = { handlers: Array<Handler<T> | null> };

function requestHandler() {
  return (api.interceptors.request as unknown as HandlerList<InternalAxiosRequestConfig>).handlers[0]!;
}
function responseHandler() {
  return (api.interceptors.response as unknown as HandlerList<unknown>).handlers[0]!;
}

function axiosError(status: number | undefined, data?: unknown, url = "/documents", code?: string) {
  const config = { url, headers: new AxiosHeaders() } as InternalAxiosRequestConfig;
  const response = status
    ? { status, data, statusText: "", headers: {}, config }
    : undefined;
  return new AxiosError("Request failed", code, config, undefined, response);
}

describe("intercepteur de requête", () => {
  it("ajoute le jeton Bearer", () => {
    setSession("jwt-123", { id: "1" } as unknown as User);
    const config = requestHandler().fulfilled({ headers: new AxiosHeaders() } as InternalAxiosRequestConfig) as InternalAxiosRequestConfig;
    expect(config.headers.Authorization).toBe("Bearer jwt-123");
  });

  it("n'ajoute rien sans session", () => {
    const config = requestHandler().fulfilled({ headers: new AxiosHeaders() } as InternalAxiosRequestConfig) as InternalAxiosRequestConfig;
    expect(config.headers.Authorization).toBeUndefined();
  });
});

describe("intercepteur de réponse", () => {
  const assign = vi.fn();

  afterEach(() => {
    assign.mockReset();
  });

  function withLocation(pathname: string) {
    vi.spyOn(window, "location", "get").mockReturnValue({ ...window.location, pathname, assign } as Location);
  }

  it("expose le message renvoyé par l'API", async () => {
    await expect(responseHandler().rejected(axiosError(400, { message: "Nom requis" }))).rejects.toMatchObject({
      message: "Nom requis",
      status: 400,
    });
  });

  it("joint les messages de validation multiples", async () => {
    await expect(responseHandler().rejected(axiosError(400, { message: ["a", "b"] }))).rejects.toMatchObject({
      message: "a, b",
    });
  });

  it("donne un message clair hors connexion et en cas de délai dépassé", async () => {
    await expect(responseHandler().rejected(axiosError(undefined))).rejects.toMatchObject({
      message: expect.stringContaining("Impossible de joindre le serveur"),
    });
    await expect(responseHandler().rejected(axiosError(undefined, undefined, "/x", "ECONNABORTED"))).rejects.toMatchObject({
      message: expect.stringContaining("trop de temps"),
    });
  });

  it("ferme la session et redirige sur 401", async () => {
    withLocation("/documents");
    setSession("jwt", { id: "1" } as unknown as User);
    await expect(responseHandler().rejected(axiosError(401))).rejects.toBeInstanceOf(AxiosError);
    expect(getToken()).toBeNull();
    expect(assign).toHaveBeenCalledWith("/login?expired=1");
  });

  it("ne redirige pas sur un 401 de la connexion (mauvais identifiants)", async () => {
    withLocation("/login");
    setSession("jwt", { id: "1" } as unknown as User);
    await expect(responseHandler().rejected(axiosError(401, { message: "Identifiants invalides" }, "/auth/login"))).rejects.toMatchObject({
      message: "Identifiants invalides",
    });
    expect(getToken()).toBe("jwt");
    expect(assign).not.toHaveBeenCalled();
  });
});

describe("utilitaires", () => {
  it("getErrorMessage", () => {
    expect(getErrorMessage(new Error("boom"))).toBe("boom");
    expect(getErrorMessage("texte")).toBe("texte");
    expect(getErrorMessage({}, "repli")).toBe("repli");
  });

  it("filenameFromDisposition", () => {
    expect(filenameFromDisposition('attachment; filename="recu.pdf"', "x")).toBe("recu.pdf");
    expect(filenameFromDisposition("attachment; filename*=UTF-8''re%C3%A7u%20mars.pdf", "x")).toBe("reçu mars.pdf");
    expect(filenameFromDisposition(undefined, "defaut.pdf")).toBe("defaut.pdf");
    expect(filenameFromDisposition("inline", "defaut.pdf")).toBe("defaut.pdf");
  });

  it("apiUrl et avatarSrc", () => {
    expect(apiUrl("users")).toMatch(/\/users$/);
    expect(avatarSrc("a b.png?v=3")).toMatch(/\/users\/profile\/avatar\/a%20b\.png$/);
    expect(avatarSrc(null)).toBeNull();
  });
});
