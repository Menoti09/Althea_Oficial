import { describe, expect, it } from "vitest";
import { destinoSeguro } from "./destino-seguro";

describe("destinoSeguro", () => {
  it("aceita caminhos internos", () => {
    expect(destinoSeguro("/dashboard")).toBe("/dashboard");
    expect(destinoSeguro("/financeiro?modulo=recebimentos")).toBe("/financeiro?modulo=recebimentos");
    expect(destinoSeguro("/convite")).toBe("/convite");
  });

  it("cai no padrão quando vazio", () => {
    expect(destinoSeguro(null)).toBe("/dashboard");
    expect(destinoSeguro(undefined)).toBe("/dashboard");
    expect(destinoSeguro("")).toBe("/dashboard");
  });

  it("recusa destinos externos", () => {
    expect(destinoSeguro("https://site-falso.com")).toBe("/dashboard");
    expect(destinoSeguro("http://site-falso.com/login")).toBe("/dashboard");
    expect(destinoSeguro("//site-falso.com")).toBe("/dashboard");
    expect(destinoSeguro("/\\site-falso.com")).toBe("/dashboard");
    expect(destinoSeguro("javascript:alert(1)")).toBe("/dashboard");
    expect(destinoSeguro("dashboard")).toBe("/dashboard");
  });

  it("recusa caracteres de controle e barra invertida", () => {
    expect(destinoSeguro("/\t/site-falso.com")).toBe("/dashboard");
    expect(destinoSeguro("/ok\n/x")).toBe("/dashboard");
    expect(destinoSeguro("/a\\b")).toBe("/dashboard");
  });

  it("respeita o padrão informado", () => {
    expect(destinoSeguro("https://x.com", "/onboarding")).toBe("/onboarding");
  });
});
