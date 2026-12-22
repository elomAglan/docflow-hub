import { describe, expect, it, vi } from "vitest";
import { escapeHtml, fileExtension, inlineKind, inlineObjectUrl, previewKind, sanitizeHtml } from "../preview";

describe("sanitizeHtml", () => {
  it("retire scripts, gestionnaires d'événements et URLs javascript:", () => {
    const dirty =
      '<p>ok</p><script>alert(1)</script><img src="x" onerror="alert(1)"><a href="javascript:alert(1)">lien</a><iframe src="https://evil"></iframe>';
    const clean = sanitizeHtml(dirty);
    expect(clean).toContain("<p>ok</p>");
    expect(clean).not.toMatch(/script|onerror|javascript:|iframe/i);
  });

  it("retire formulaires et styles", () => {
    const clean = sanitizeHtml('<form action="/x"><input name="p"></form><div style="position:fixed">x</div>');
    expect(clean).not.toMatch(/form|input|style=/i);
  });

  it("conserve les tableaux (aperçu Excel)", () => {
    expect(sanitizeHtml("<table><tr><td>1</td></tr></table>")).toContain("<td>1</td>");
  });
});

describe("escapeHtml", () => {
  it("échappe les caractères spéciaux", () => {
    expect(escapeHtml(`<b a="1">'&'</b>`)).toBe("&lt;b a=&quot;1&quot;&gt;&#39;&amp;&#39;&lt;/b&gt;");
  });
});

describe("types de fichiers", () => {
  it("fileExtension", () => {
    expect(fileExtension("Rapport.Final.PDF")).toBe("pdf");
    expect(fileExtension(".env")).toBe("");
    expect(fileExtension(undefined)).toBe("");
  });

  it("previewKind", () => {
    expect(previewKind("a.docx")).toBe("word");
    expect(previewKind("a.csv")).toBe("sheet");
    expect(previewKind("a.pdf")).toBe("file");
  });

  it("inlineKind n'autorise que PDF et images", () => {
    expect(inlineKind("a.pdf")).toBe("pdf");
    expect(inlineKind("a.svg")).toBe("image");
    expect(inlineKind("a.html")).toBeNull();
    expect(inlineKind("a.htm")).toBeNull();
    expect(inlineKind("sans-extension")).toBeNull();
  });
});

describe("inlineObjectUrl", () => {
  it("impose le type MIME du blob", () => {
    const create = vi.fn((blob: Blob) => `blob:${blob.type}`);
    vi.stubGlobal("URL", { ...URL, createObjectURL: create });
    const html = new Blob(["<script>alert(1)</script>"], { type: "text/html" });

    expect(inlineObjectUrl(html, "piege.pdf")).toBe("blob:application/pdf");
    expect(inlineObjectUrl(html, "photo.png")).toBe("blob:image/png");
    expect(inlineObjectUrl(html, "page.html")).toBeNull();
    expect(create).toHaveBeenCalledTimes(2);
    vi.unstubAllGlobals();
  });
});
