import { describe, expect, it } from "vitest";
import {
  cnpjValido,
  cpfValido,
  formatarCpfCnpj,
  formatarTelefone,
  telefoneValido,
  tipoDocumento,
} from "./documento";

describe("cpfValido", () => {
  it("aceita CPF válido com ou sem máscara", () => {
    expect(cpfValido("529.982.247-25")).toBe(true);
    expect(cpfValido("52998224725")).toBe(true);
  });
  it("recusa dígito verificador errado, tamanho errado e números repetidos", () => {
    expect(cpfValido("529.982.247-24")).toBe(false);
    expect(cpfValido("5299822472")).toBe(false);
    expect(cpfValido("111.111.111-11")).toBe(false);
  });
});

describe("cnpjValido", () => {
  it("aceita CNPJ válido com ou sem máscara", () => {
    expect(cnpjValido("11.222.333/0001-81")).toBe(true);
    expect(cnpjValido("11222333000181")).toBe(true);
  });
  it("recusa dígito verificador errado e números repetidos", () => {
    expect(cnpjValido("11.222.333/0001-80")).toBe(false);
    expect(cnpjValido("00.000.000/0000-00")).toBe(false);
  });
});

describe("tipoDocumento", () => {
  it("identifica CPF, CNPJ ou inválido", () => {
    expect(tipoDocumento("529.982.247-25")).toBe("cpf");
    expect(tipoDocumento("11.222.333/0001-81")).toBe("cnpj");
    expect(tipoDocumento("123")).toBeNull();
  });
});

describe("formatarCpfCnpj", () => {
  it("aplica máscara de CPF até 11 dígitos", () => {
    expect(formatarCpfCnpj("529")).toBe("529");
    expect(formatarCpfCnpj("5299822")).toBe("529.982.2");
    expect(formatarCpfCnpj("52998224725")).toBe("529.982.247-25");
  });
  it("vira máscara de CNPJ acima de 11 dígitos e corta em 14", () => {
    expect(formatarCpfCnpj("112223330001")).toBe("11.222.333/0001");
    expect(formatarCpfCnpj("11222333000181")).toBe("11.222.333/0001-81");
    expect(formatarCpfCnpj("1122233300018199")).toBe("11.222.333/0001-81");
  });
});

describe("telefone", () => {
  it("valida celular e fixo com DDD", () => {
    expect(telefoneValido("(11) 94343-2082")).toBe(true);
    expect(telefoneValido("1123456789")).toBe(true);
    expect(telefoneValido("(11) 84343-2082")).toBe(false);
    expect(telefoneValido("(01) 94343-2082")).toBe(false);
    expect(telefoneValido("943432082")).toBe(false);
  });
  it("aplica máscara progressiva", () => {
    expect(formatarTelefone("1")).toBe("(1");
    expect(formatarTelefone("119")).toBe("(11) 9");
    expect(formatarTelefone("1123456789")).toBe("(11) 2345-6789");
    expect(formatarTelefone("11943432082")).toBe("(11) 94343-2082");
  });
});
