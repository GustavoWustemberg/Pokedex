// Tradução EN → PT-BR em tempo de execução (a PokéAPI não tem textos em português).
// Cache em memória + localStorage: cada texto é traduzido uma única vez por navegador.

const LS_KEY = "pokedex.i18n.v1";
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
      withTimeout(google(t), 5000)
        .catch(() => withTimeout(myMemory(t), 5000))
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
