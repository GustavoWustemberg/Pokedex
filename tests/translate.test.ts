import { describe, expect, it } from "vitest";
import { preprocess } from "../lib/translate";

describe("preprocess (termos do jogo antes de traduzir)", () => {
  it("troca tipo em caixa alta pelo nome em português", () => {
    expect(preprocess("Powers up GRASS-type moves in a pinch.")).toBe("Powers up Planta-type moves when its HP is low.");
  });

  it("'Planta moves' vira 'Planta-type moves'", () => {
    expect(preprocess("Ups GRASS moves.")).toBe("Boosts Planta-type moves.");
  });

  it("não mexe em palavras comuns em minúsculas ou capitalizadas sem '-type'", () => {
    expect(preprocess("It is a normal day near the ice and Poison ivy.")).toBe("It is a normal day near the ice and Poison ivy.");
  });

  it("estatísticas em caixa alta ficam como estão", () => {
    expect(preprocess("Raises SPEED in sunshine.")).toBe("Raises SPEED in sunshine.");
  });
});