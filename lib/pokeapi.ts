import { tr, HABITAT_PT } from "./translate";

const API = "https://pokeapi.co/api/v2";
const cache = new Map<string, Promise<any>>();

function get<T = any>(url: string): Promise<T> {
  if (!cache.has(url)) {
    cache.set(
      url,
      fetch(url).then((r) => {
        if (!r.ok) throw new Error(`${r.status} ${url}`);
        return r.json();
      }).catch((e) => { cache.delete(url); throw e; })
    );
  }
  return cache.get(url)!;
}

export type ListItem = { id: number; name: string };

export async function getList(): Promise<ListItem[]> {
  const d = await get(`${API}/pokemon?limit=1025`);
  return d.results.map((r: any) => ({
    id: Number(r.url.split("/").filter(Boolean).pop()),
    name: r.name,
  }));
}

export const listSprite = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;

/* ---------- sprites por jogo ---------- */

export type SpriteSet = {
  key: string;
  group: string;
  label: string;
  front?: string;
  back?: string;
  shinyFront?: string;
  shinyBack?: string;
};

const GAMES: Record<string, Record<string, string>> = {
  "generation-i": { "red-blue": "Red / Blue", yellow: "Yellow" },
  "generation-ii": { gold: "Gold", silver: "Silver", crystal: "Crystal" },
  "generation-iii": { emerald: "Emerald", "firered-leafgreen": "FireRed / LeafGreen", "ruby-sapphire": "Ruby / Sapphire" },
  "generation-iv": { "diamond-pearl": "Diamond / Pearl", platinum: "Platinum", "heartgold-soulsilver": "HeartGold / SoulSilver" },
  "generation-v": { "black-white": "Black / White" },
  "generation-vi": { "x-y": "X / Y", "omegaruby-alphasapphire": "Omega Ruby / Alpha Sapphire" },
  "generation-vii": { "ultra-sun-ultra-moon": "Ultra Sun / Ultra Moon", icons: "Icons" },
  "generation-viii": { icons: "Icons" },
};
const GEN_LABEL: Record<string, string> = {
  "generation-i": "Geração I", "generation-ii": "Geração II", "generation-iii": "Geração III",
  "generation-iv": "Geração IV", "generation-v": "Geração V", "generation-vi": "Geração VI",
  "generation-vii": "Geração VII", "generation-viii": "Geração VIII",
};

export function buildSpriteSets(p: any): SpriteSet[] {
  const s = p.sprites;
  const sets: SpriteSet[] = [];
  const art = s.other?.["official-artwork"];
  if (art?.front_default)
    sets.push({ key: "artwork", group: "Moderno", label: "Arte oficial", front: art.front_default, shinyFront: art.front_shiny });
  const home = s.other?.home;
  if (home?.front_default)
    sets.push({ key: "home", group: "Moderno", label: "HOME", front: home.front_default, shinyFront: home.front_shiny });
  const dw = s.other?.dream_world;
  if (dw?.front_default) sets.push({ key: "dw", group: "Moderno", label: "Dream World", front: dw.front_default });

  for (const [gen, games] of Object.entries(GAMES)) {
    const g = s.versions?.[gen];
    if (!g) continue;
    for (const [gk, label] of Object.entries(games)) {
      const v = g[gk];
      if (!v || !v.front_default) continue;
      sets.push({
        key: `${gen}/${gk}`, group: GEN_LABEL[gen], label,
        front: v.front_default, back: v.back_default,
        shinyFront: v.front_shiny, shinyBack: v.back_shiny,
      });
    }
  }
  const anim = s.versions?.["generation-v"]?.["black-white"]?.animated;
  if (anim?.front_default)
    sets.push({
      key: "bw-animated", group: "Geração V", label: "Black / White (animado)",
      front: anim.front_default, back: anim.back_default, shinyFront: anim.front_shiny, shinyBack: anim.back_shiny,
    });
  if (s.front_default && !sets.some((x) => x.group === "Moderno" && x.key === "artwork"))
    sets.push({ key: "default", group: "Moderno", label: "Padrão", front: s.front_default, back: s.back_default, shinyFront: s.front_shiny, shinyBack: s.back_shiny });
  return sets;
}

/* ---------- detalhe ---------- */

export type Evo = { id: number; name: string; trigger: string };
export type AbilityInfo = { name: string; hidden: boolean; text: string };
export type Detail = {
  id: number; name: string; genus: string; height: number; weight: number;
  types: string[]; stats: { name: string; value: number }[];
  entry: string; cry?: string; sprites: SpriteSet[];
  abilities: AbilityInfo[]; evolutions: Evo[][];
  captureRate: number; color: string; habitat?: string;
};

const pick = (arr: any[], key = "name") =>
  arr.find((x) => x.language.name === "pt-BR" || x.language.name === "pt-br") ??
  arr.find((x) => x.language.name === "en");

const clean = (t: string) => t.replace(/[\n\f­]/g, " ").replace(/\s+/g, " ").trim();

function flattenChain(node: any): Evo[][] {
  // agrupa por estágio (profundidade)
  const stages: Evo[][] = [];
  const walk = (n: any, depth: number) => {
    const d = n.evolution_details?.[0];
    let trigger = "";
    if (d) {
      if (d.min_level) trigger = `Nv. ${d.min_level}`;
      else if (d.item) trigger = d.item.name.replace(/-/g, " ");
      else if (d.trigger?.name === "trade") trigger = "Troca";
      else if (d.min_happiness) trigger = "Amizade";
      else trigger = d.trigger?.name?.replace(/-/g, " ") ?? "";
    }
    const id = Number(n.species.url.split("/").filter(Boolean).pop());
    (stages[depth] ||= []).push({ id, name: n.species.name, trigger });
    n.evolves_to.forEach((c: any) => walk(c, depth + 1));
  };
  walk(node, 0);
  return stages;
}

export async function getDetail(id: number): Promise<Detail> {
  const p = await get(`${API}/pokemon/${id}`);
  const sp = await get(p.species.url);
  const [chain, abilities] = await Promise.all([
    get(sp.evolution_chain.url),
    Promise.all(
      p.abilities.map(async (a: any) => {
        const ab = await get(a.ability.url);
        const name = pick(ab.names)?.name ?? a.ability.name;
        const eff =
          pick(ab.flavor_text_entries.map((f: any) => ({ ...f, name: f.flavor_text })))?.flavor_text ??
          pick(ab.effect_entries)?.short_effect ?? "";
        return { name, hidden: a.is_hidden, text: clean(eff) } as AbilityInfo;
      })
    ),
  ]);
  const flavor = sp.flavor_text_entries.filter((f: any) => f.language.name === "en");
  const ptFlavor = sp.flavor_text_entries.filter((f: any) => f.language.name === "pt-BR" || f.language.name === "pt-br");
  const entry = (ptFlavor.at(-1) ?? flavor.at(-1))?.flavor_text ?? "";
  const fixedTriggers = new Set(["Troca", "Amizade"]);
  const needsTr = (t: string) => t && !t.startsWith("Nv.") && !fixedTriggers.has(t);

  // a PokéAPI não tem português: traduzimos o que vier em inglês (com cache)
  const [entryPt, genusPt, abilitiesPt, evolutionsPt] = await Promise.all([
    ptFlavor.length ? Promise.resolve(clean(entry)) : tr(clean(entry)),
    ptGenus(sp),
    Promise.all(abilities.map(async (a: AbilityInfo) => ({ ...a, name: await tr(a.name), text: await tr(a.text) }))),
    Promise.all(
      flattenChain(chain.chain).map((stage) =>
        Promise.all(stage.map(async (e) => ({ ...e, trigger: needsTr(e.trigger) ? await tr(e.trigger) : e.trigger })))
      )
    ),
  ]);
  return {
    id: p.id,
    name: pick(sp.names)?.name ?? p.name,
    genus: genusPt,
    height: p.height / 10, weight: p.weight / 10,
    types: p.types.map((t: any) => t.type.name),
    stats: p.stats.map((s: any) => ({ name: s.stat.name, value: s.base_stat })),
    entry: entryPt,
    cry: p.cries?.latest,
    sprites: buildSpriteSets(p),
    abilities: abilitiesPt,
    evolutions: evolutionsPt,
    captureRate: sp.capture_rate,
    color: sp.color?.name ?? "",
    habitat: sp.habitat?.name ? HABITAT_PT[sp.habitat.name] ?? sp.habitat.name : undefined,
  };
}

async function ptGenus(sp: any): Promise<string> {
  const pt = sp.genera.find((g: any) => g.language.name === "pt-br");
  if (pt) return pt.genus;
  const en: string = sp.genera.find((g: any) => g.language.name === "en")?.genus ?? "";
  // "Mouse Pokémon" → "Pokémon Rato" (traduz só o termo antes de "Pokémon")
  const m = en.match(/^(.*)\s+Pok[eé]mon$/i);
  if (m) {
    const t = (await tr(m[1])).replace(/\.$/, "").toLowerCase();
    return `Pokémon ${t.charAt(0).toUpperCase()}${t.slice(1)}`;
  }
  return tr(en);
}

export const STAT_LABEL: Record<string, string> = {
  hp: "PS", attack: "Ataque", defense: "Defesa",
  "special-attack": "Atq. Esp.", "special-defense": "Def. Esp.", speed: "Veloc.",
};
export const TYPE_LABEL: Record<string, string> = {
  normal: "Normal", fire: "Fogo", water: "Água", electric: "Elétrico", grass: "Planta", ice: "Gelo",
  fighting: "Lutador", poison: "Veneno", ground: "Terrestre", flying: "Voador", psychic: "Psíquico",
  bug: "Inseto", rock: "Pedra", ghost: "Fantasma", dragon: "Dragão", dark: "Sombrio", steel: "Aço", fairy: "Fada",
};

/* ---------- nomes oficiais ---------- */

const NAME_FIX: Record<string, string> = {
  "mr-mime": "Mr. Mime", "mime-jr": "Mime Jr.", "mr-rime": "Mr. Rime", "nidoran-f": "Nidoran♀", "nidoran-m": "Nidoran♂",
  farfetchd: "Farfetch'd", sirfetchd: "Sirfetch'd", "ho-oh": "Ho-Oh", "porygon-z": "Porygon-Z", "type-null": "Type: Null",
  "jangmo-o": "Jangmo-o", "hakamo-o": "Hakamo-o", "kommo-o": "Kommo-o", flabebe: "Flabébé",
};
export const displayName = (slug: string) =>
  NAME_FIX[slug] ?? slug.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

/* ---------- filtros ---------- */

export const GENERATIONS = [
  { n: "I", from: 1, to: 151 }, { n: "II", from: 152, to: 251 }, { n: "III", from: 252, to: 386 },
  { n: "IV", from: 387, to: 493 }, { n: "V", from: 494, to: 649 }, { n: "VI", from: 650, to: 721 },
  { n: "VII", from: 722, to: 809 }, { n: "VIII", from: 810, to: 905 }, { n: "IX", from: 906, to: 1025 },
];

/** ids (≤1025) de um tipo */
export async function getIdsByType(type: string): Promise<Set<number>> {
  const d = await get(`${API}/type/${type}`);
  const ids = d.pokemon
    .map((x: any) => Number(x.pokemon.url.split("/").filter(Boolean).pop()))
    .filter((n: number) => n <= 1025);
  return new Set<number>(ids);
}

/* ---------- pré-carregamento (só dados crus, sem tradução) ---------- */

export function prefetch(id: number) {
  get(`${API}/pokemon/${id}`)
    .then((p) => get(p.species.url))
    .then((sp) => get(sp.evolution_chain.url))
    .catch(() => {});
}

/* ---------- formas alternativas (mega, regionais…) ---------- */

export type Variety = {
  key: string; label: string; types: string[]; stats: { name: string; value: number }[];
  height: number; weight: number; sprites: SpriteSet[]; cry?: string;
};

const VARIETY_LABEL: [RegExp, string][] = [
  [/-mega-x$/, "Mega X"], [/-mega-y$/, "Mega Y"], [/-mega$/, "Mega"], [/-gmax$/, "Gigantamax"],
  [/-alola$/, "Alola"], [/-galar$/, "Galar"], [/-hisui$/, "Hisui"], [/-paldea/, "Paldea"],
  [/-primal$/, "Primal"],
];
export function varietyLabel(base: string, name: string) {
  for (const [re, l] of VARIETY_LABEL) if (re.test(name)) return l;
  const rest = name.startsWith(base + "-") ? name.slice(base.length + 1) : name;
  return displayName(rest);
}

export async function getVarieties(id: number): Promise<{ name: string; url: string; isDefault: boolean }[]> {
  const p = await get(`${API}/pokemon/${id}`);
  const sp = await get(p.species.url);
  return sp.varieties.map((v: any) => ({ name: v.pokemon.name, url: v.pokemon.url, isDefault: v.is_default }));
}

export async function getVariety(url: string, label: string): Promise<Variety> {
  const p = await get(url);
  return {
    key: p.name, label,
    types: p.types.map((t: any) => t.type.name),
    stats: p.stats.map((s: any) => ({ name: s.stat.name, value: s.base_stat })),
    height: p.height / 10, weight: p.weight / 10,
    sprites: buildSpriteSets(p), cry: p.cries?.latest,
  };
}

/* ---------- tipos do time + tabela de efetividade ---------- */

export async function getTypes(id: number): Promise<string[]> {
  const p = await get(`${API}/pokemon/${id}`);
  return p.types.map((t: any) => t.type.name);
}

const CHART: Record<string, { x2?: string[]; x05?: string[]; x0?: string[] }> = {
  normal: { x05: ["rock", "steel"], x0: ["ghost"] },
  fire: { x2: ["grass", "ice", "bug", "steel"], x05: ["fire", "water", "rock", "dragon"] },
  water: { x2: ["fire", "ground", "rock"], x05: ["water", "grass", "dragon"] },
  electric: { x2: ["water", "flying"], x05: ["electric", "grass", "dragon"], x0: ["ground"] },
  grass: { x2: ["water", "ground", "rock"], x05: ["fire", "grass", "poison", "flying", "bug", "dragon", "steel"] },
  ice: { x2: ["grass", "ground", "flying", "dragon"], x05: ["fire", "water", "ice", "steel"] },
  fighting: { x2: ["normal", "ice", "rock", "dark", "steel"], x05: ["poison", "flying", "psychic", "bug", "fairy"], x0: ["ghost"] },
  poison: { x2: ["grass", "fairy"], x05: ["poison", "ground", "rock", "ghost"], x0: ["steel"] },
  ground: { x2: ["fire", "electric", "poison", "rock", "steel"], x05: ["grass", "bug"], x0: ["flying"] },
  flying: { x2: ["grass", "fighting", "bug"], x05: ["electric", "rock", "steel"] },
  psychic: { x2: ["fighting", "poison"], x05: ["psychic", "steel"], x0: ["dark"] },
  bug: { x2: ["grass", "psychic", "dark"], x05: ["fire", "fighting", "poison", "flying", "ghost", "steel", "fairy"] },
  rock: { x2: ["fire", "ice", "flying", "bug"], x05: ["fighting", "ground", "steel"] },
  ghost: { x2: ["psychic", "ghost"], x05: ["dark"], x0: ["normal"] },
  dragon: { x2: ["dragon"], x05: ["steel"], x0: ["fairy"] },
  dark: { x2: ["psychic", "ghost"], x05: ["fighting", "dark", "fairy"] },
  steel: { x2: ["ice", "rock", "fairy"], x05: ["fire", "water", "electric", "steel"] },
  fairy: { x2: ["fighting", "dragon", "dark"], x05: ["fire", "poison", "steel"] },
};
export const ALL_TYPES = Object.keys(CHART);

/** multiplicador de cada tipo atacante contra um Pokémon com esses tipos */
export function damageTaken(defTypes: string[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const atk of ALL_TYPES) {
    let m = 1;
    for (const d of defTypes) {
      const c = CHART[atk];
      if (c.x0?.includes(d)) m *= 0;
      else if (c.x2?.includes(d)) m *= 2;
      else if (c.x05?.includes(d)) m *= 0.5;
    }
    out[atk] = m;
  }
  return out;
}