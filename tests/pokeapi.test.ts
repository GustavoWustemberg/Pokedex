import { describe, expect, it } from "vitest";
import { ALL_TYPES, GENERATIONS, buildSpriteSets, damageTaken, displayName, isCosmeticForm, varietyLabel } from "../lib/pokeapi";

describe("damageTaken (efetividade defensiva)", () => {
  it("Bulbasaur (Planta/Veneno): fraco a Fogo, Gelo, Voador e Psíquico", () => {
    const d = damageTaken(["grass", "poison"]);
    for (const t of ["fire", "ice", "flying", "psychic"]) expect(d[t]).toBe(2);
  });

  it("multiplica os dois tipos (resistência dupla = ¼)", () => {
    const d = damageTaken(["grass", "poison"]);
    expect(d.grass).toBe(0.25);
    expect(d.water).toBe(0.5);
    expect(d.fairy).toBe(0.5);
  });

  it("Charizard (Fogo/Voador): Pedra ×4 e imune a Terrestre", () => {
    const d = damageTaken(["fire", "flying"]);
    expect(d.rock).toBe(4);
    expect(d.ground).toBe(0);
  });

  it("imunidades: Fantasma ignora Normal e Lutador", () => {
    const d = damageTaken(["ghost"]);
    expect(d.normal).toBe(0);
    expect(d.fighting).toBe(0);
  });

  it("devolve um valor para cada um dos 18 tipos", () => {
    expect(ALL_TYPES).toHaveLength(18);
    expect(Object.keys(damageTaken(["normal"]))).toHaveLength(18);
  });
});

describe("displayName", () => {
  it.each([
    ["charizard", "Charizard"],
    ["tapu-koko", "Tapu Koko"],
    ["mr-mime", "Mr. Mime"],
    ["nidoran-f", "Nidoran♀"],
    ["ho-oh", "Ho-Oh"],
    ["farfetchd", "Farfetch'd"],
  ])("%s → %s", (slug, nome) => expect(displayName(slug)).toBe(nome));
});

describe("varietyLabel", () => {
  it.each([
    ["charizard", "charizard-mega-x", "Mega X"],
    ["charizard", "charizard-mega-y", "Mega Y"],
    ["blastoise", "blastoise-mega", "Mega"],
    ["charizard", "charizard-gmax", "Gigantamax"],
    ["raichu", "raichu-alola", "Alola"],
    ["pikachu", "pikachu-cosplay", "Cosplay"],
  ])("%s / %s → %s", (base, name, rotulo) => expect(varietyLabel(base, name)).toBe(rotulo));
});

describe("isCosmeticForm", () => {
  it.each(["pikachu-cosplay", "pikachu-rock-star", "pikachu-original-cap", "pikachu-world-cap", "pikachu-starter", "raticate-totem-alola"])(
    "%s é só estética", (n) => expect(isCosmeticForm(n)).toBe(true));

  it.each(["charizard-mega-x", "charizard-gmax", "raichu-alola", "pikachu-gmax", "meowth-galar"])(
    "%s é uma forma de verdade", (n) => expect(isCosmeticForm(n)).toBe(false));
});

describe("GENERATIONS", () => {
  it("cobre 1 a 1025 sem buracos nem sobreposição", () => {
    expect(GENERATIONS[0].from).toBe(1);
    expect(GENERATIONS.at(-1)!.to).toBe(1025);
    GENERATIONS.slice(1).forEach((g, i) => expect(g.from).toBe(GENERATIONS[i].to + 1));
  });
});

describe("buildSpriteSets", () => {
  const pokemon = {
    sprites: {
      front_default: "f", back_default: "b",
      other: {
        "official-artwork": { front_default: "art", front_shiny: "art-s" },
        home: { front_default: "home" },
      },
      versions: {
        "generation-i": {
          "red-blue": { front_default: "rb", back_default: "rb-b" },
          yellow: { front_default: null },
        },
        "generation-ii": { gold: { front_default: "g", back_default: "g-b", front_shiny: "g-s" } },
      },
    },
  };
  const sets = buildSpriteSets(pokemon);

  it("lista arte oficial, HOME e os jogos que têm sprite", () => {
    expect(sets.map((s) => s.key)).toEqual(["artwork", "home", "generation-i/red-blue", "generation-ii/gold"]);
  });

  it("ignora jogos sem sprite (Yellow ficou de fora)", () => {
    expect(sets.some((s) => s.label === "Yellow")).toBe(false);
  });

  it("guarda frente, costas e shiny de cada jogo", () => {
    const gold = sets.find((s) => s.label === "Gold")!;
    expect(gold).toMatchObject({ group: "Geração II", front: "g", back: "g-b", shinyFront: "g-s" });
  });
});