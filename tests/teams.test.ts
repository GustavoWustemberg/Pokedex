import { describe, expect, it } from "vitest";
import { TEAM_MAX, buildTeamLink, parseTeamLink } from "../lib/teams";

const timeParam = (url: string) => new URL(url).searchParams.get("time");

describe("link de compartilhamento de time", () => {
  it("ida e volta preserva nome e membros", () => {
    const url = buildTeamLink("https://exemplo.dev", "Time Fogo", [6, 38, 59]);
    expect(parseTeamLink(timeParam(url))).toEqual({ name: "Time Fogo", members: [6, 38, 59] });
  });

  it("':' e ',' no nome não quebram o formato", () => {
    const url = buildTeamLink("https://exemplo.dev", "A:B,C", [1]);
    expect(parseTeamLink(timeParam(url))?.members).toEqual([1]);
  });

  it("descarta ids inválidos, repetidos e passa do limite do time", () => {
    const r = parseTeamLink("T:0,1,1,2,1026,abc,3,4,5,6,7");
    expect(r?.members).toEqual([1, 2, 3, 4, 5, 6]);
    expect(r!.members.length).toBeLessThanOrEqual(TEAM_MAX);
  });

  it("devolve null para entradas sem time válido", () => {
    expect(parseTeamLink(null)).toBeNull();
    expect(parseTeamLink("sem-dois-pontos")).toBeNull();
    expect(parseTeamLink("T:abc,0,2000")).toBeNull();
  });

  it("nome vazio ganha um nome padrão", () => {
    expect(parseTeamLink(":25")?.name).toBe("Time importado");
  });
});