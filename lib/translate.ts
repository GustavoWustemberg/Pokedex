// Tradução EN → PT-BR em tempo de execução (a PokéAPI não tem textos em português).
// Cache em memória + localStorage: cada texto é traduzido uma única vez por navegador.

const LS_KEY = "pokedex.i18n.v3";
const mem = new Map<string, string>();
const inflight = new Map<string, Promise<string>>();
let loaded = false;

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) Object.entries(JSON.parse(raw) as Record<string, string>).forEach(([k, v]) => mem.set(k, v));
  } catch {}
}

let saveTimer: ReturnType<typeof setTimeout> | undefined;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(LS_KEY, JSON.stringify(Object.fromEntries(mem))); } catch {}
  }, 400);
}

async function google(q: string): Promise<string> {
  const r = await fetch(
    `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=pt&dt=t&q=${encodeURIComponent(q)}`
  );
  if (!r.ok) throw new Error(String(r.status));
  const j = await r.json();
  const out = (j[0] as any[]).map((x) => x[0]).join("");
  if (!out) throw new Error("vazio");
  return out;
}

async function myMemory(q: string): Promise<string> {
  const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(q)}&langpair=en|pt-BR`);
  const j = await r.json();
  const out: string = j?.responseData?.translatedText ?? "";
  if (j.responseStatus !== 200 || !out || /MYMEMORY WARNING/i.test(out)) throw new Error("mymemory");
  return out;
}

const withTimeout = <T,>(p: Promise<T>, ms: number) =>
  Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);

/* ---------- pré-processamento: termos do jogo que a tradução automática erra ---------- */
const TYPE_PT: Record<string, string> = {
  NORMAL: "Normal", FIRE: "Fogo", WATER: "Água", ELECTRIC: "Elétrico", GRASS: "Planta", ICE: "Gelo",
  FIGHTING: "Lutador", POISON: "Veneno", GROUND: "Terrestre", FLYING: "Voador", PSYCHIC: "Psíquico",
  BUG: "Inseto", ROCK: "Pedra", GHOST: "Fantasma", DRAGON: "Dragão", DARK: "Sombrio", STEEL: "Aço", FAIRY: "Fada",
};
const TYPE_RE = new RegExp(`\\b(${Object.keys(TYPE_PT).join("|")})(-type)?\\b`, "gi");
export function preprocess(text: string): string {
  return text
    // "GRASS-type" / "Grass-type" / "GRASS" (caixa alta) → nome em português
    .replace(TYPE_RE, (m, w: string, suf?: string) => (suf || w === w.toUpperCase() ? TYPE_PT[w.toUpperCase()] + (suf ?? "") : m))
    // "Planta moves" → "Planta-type moves" (a tradução entende melhor "movimentos do tipo Planta")
    .replace(/(^|\s)(Normal|Fogo|Água|Elétrico|Planta|Gelo|Lutador|Veneno|Terrestre|Voador|Psíquico|Inseto|Pedra|Fantasma|Dragão|Sombrio|Aço|Fada) moves\b/g, "$1$2-type moves")
    .replace(/\bUps\b/g, "Boosts")
    .replace(/\bin a pinch\b/gi, "when its HP is low");
}
/** Traduz um texto. Se tudo falhar, devolve o original (nunca lança). */
export async function tr(text: string): Promise<string> {
  const t = text?.trim();
  if (!t) return text;
  load();
  const hit = mem.get(t);
  if (hit) return hit;
  if (!inflight.has(t)) {
    inflight.set(
      t,
      withTimeout(google(preprocess(t)), 5000)
        .catch(() => withTimeout(myMemory(preprocess(t)), 5000))
        .then((out) => { mem.set(t, out); persist(); return out; })
        .catch(() => t)
        .finally(() => inflight.delete(t))
    );
  }
  return inflight.get(t)!;
}

/** Habitats da PokéAPI → português (fixo, sem depender de tradução automática). */
export const HABITAT_PT: Record<string, string> = {
  cave: "Caverna", forest: "Floresta", grassland: "Campos", mountain: "Montanha",
  rare: "Raro", "rough-terrain": "Terreno acidentado", sea: "Mar", urban: "Urbano", "waters-edge": "Beira d'água",
};
