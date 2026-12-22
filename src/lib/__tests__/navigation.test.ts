import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "../navigation";

describe("safeRedirectPath", () => {
  it("garde un chemin interne", () => {
    expect(safeRedirectPath("/documents?page=2")).toBe("/documents?page=2");
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "documents",
    "/login",
    "/login?expired=1",
    undefined,
    42,
  ])("refuse %s", (value) => {
    expect(safeRedirectPath(value)).toBe("/");
  });

  it("utilise le repli fourni", () => {
    expect(safeRedirectPath(null, "/dashboard")).toBe("/dashboard");
  });
});
