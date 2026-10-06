import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  GRUPOS_LIBERAVEIS,
  MODULOS_GESTOR,
  MODULOS_LIBERAVEIS,
  PERFIL_GESTOR,
  papelDoRole,
  podeAcessar,
  podeAlgum,
  rotaInicial,
  sanitizarModulos,
  type Perfil,
} from "./permissoes";

const financeiro: Perfil = { papel: "funcionario", modulos: ["lancamentos", "radar"] };

describe("permissoes", () => {
  it("dono e admin são gestores; qualquer outro papel é funcionário", () => {
    expect(papelDoRole("owner")).toBe("gestor");
    expect(papelDoRole("admin")).toBe("gestor");
    expect(papelDoRole("staff")).toBe("funcionario");
    expect(papelDoRole(null)).toBe("funcionario");
  });

  it("gestor acessa tudo, inclusive plano e equipe", () => {
    expect(podeAcessar(PERFIL_GESTOR, "equipe")).toBe(true);
    expect(podeAcessar(PERFIL_GESTOR, "plano")).toBe(true);
    expect(podeAcessar(PERFIL_GESTOR, "leads")).toBe(true);
  });

  it("funcionário só acessa o que foi liberado", () => {
    expect(podeAcessar(financeiro, "lancamentos")).toBe(true);
    expect(podeAcessar(financeiro, "radar")).toBe(true);
    expect(podeAcessar(financeiro, "pacientes")).toBe(false);
    expect(podeAlgum(financeiro, ["pacientes", "radar"])).toBe(true);
    expect(podeAlgum(financeiro, ["pacientes", "agenda"])).toBe(false);
  });

  it("módulos do gestor nunca são liberados pra funcionário, nem sem restrição", () => {
    const semRestricao: Perfil = { papel: "funcionario", modulos: null };
    for (const modulo of MODULOS_GESTOR) {
      expect(podeAcessar(semRestricao, modulo)).toBe(false);
      expect(MODULOS_LIBERAVEIS).not.toContain(modulo);
    }
  });

  it("sanitiza a lista: descarta inválidos, módulos do gestor e repetidos, na ordem do menu", () => {
    expect(sanitizarModulos(["pacientes", "agenda", "equipe", "xyz", "agenda", 3])).toEqual([
      "agenda",
      "pacientes",
    ]);
    expect(sanitizarModulos("agenda")).toEqual([]);
  });

  it("rota inicial é o primeiro módulo liberado na ordem do menu", () => {
    expect(rotaInicial(PERFIL_GESTOR)).toBe("/dashboard");
    expect(rotaInicial(financeiro)).toBe("/ia");
    expect(rotaInicial({ papel: "funcionario", modulos: ["leads"] })).toBe("/crm?modulo=leads");
    expect(rotaInicial({ papel: "funcionario", modulos: [] })).toBeNull();
  });

  it("grupos liberáveis não incluem Configurações", () => {
    expect(GRUPOS_LIBERAVEIS.map((g) => g.funcao)).not.toContain("configuracoes");
    expect(GRUPOS_LIBERAVEIS.flatMap((g) => g.modulos)).toEqual([...MODULOS_LIBERAVEIS]);
  });

  it("a lista do banco (migration 022, modulos_liberaveis) é a mesma do app", () => {
    const sql = readFileSync(new URL("../supabase/migrations/022_equipe_permissoes.sql", import.meta.url), "utf8");
    const corpo = sql.split("function public.modulos_liberaveis()")[1].split("]::text[]")[0];
    const doBanco = Array.from(corpo.matchAll(/'([A-Za-z]+)'/g), (m) => m[1]);
    expect([...doBanco].sort()).toEqual([...MODULOS_LIBERAVEIS].sort());
  });
});
