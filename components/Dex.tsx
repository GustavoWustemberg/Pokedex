"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { getList, getDetail, listSprite, TYPE_LABEL, displayName, prefetch, getIdsByType, GENERATIONS, ALL_TYPES, type ListItem, type Detail } from "@/lib/pokeapi";
import { sfx, playCry, setSoundEnabled } from "@/lib/sound";
import Ficha from "./Ficha";
import Teams from "./Teams";
import { useFeedback } from "./Feedback";
import { useTeams } from "@/lib/teams";
import { useFavorites } from "@/lib/favorites";

const pad = (n: number) => String(n).padStart(3, "0");
const ROW = 56;

export default function Dex() {
  const [list, setList] = useState<ListItem[]>([]);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const [open, setOpen] = useState(false);
  const [jumping, setJumping] = useState(false); // navegando entre evoluções com a ficha aberta
  const [sound, setSound] = useState(true);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [err, setErr] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [vh, setVh] = useState(800);
  const [teamsOpen, setTeamsOpen] = useState(false);
  const { toast, confirm } = useFeedback();
  const teams = useTeams();

  const addToTeam = (id: number, name: string) => {
    const r = teams.add(id);
    if (r === "ok") { sfx.select(); toast(`${name} entrou no time`); }
    else if (r === "full") toast("O time já tem 6 Pokémon", "warn");
    else toast(`${name} já está no time`, "warn");
  };

  // saltos por id usam o índice da lista completa, então limpamos busca e filtros antes
  const showInFullList = () => { setQ(""); setGen(-1); setType(""); setOnlyFav(false); };

  const goTo = (id: number) => {
    showInFullList();
    const idx = list.findIndex((p) => p.id === id);
    if (idx >= 0) { setTeamsOpen(false); setOpen(false); setSel(idx); sfx.select(); }
  };

  useEffect(() => { getList().then(setList).catch(() => setErr(true)); }, []);

  // filtros
  const [gen, setGen] = useState(-1);
  const [type, setType] = useState("");
  const [onlyFav, setOnlyFav] = useState(false);
  const [typeIds, setTypeIds] = useState<Set<number> | null>(null);
  const { favs, toggle: toggleFav } = useFavorites();
  const activeFilters = (gen >= 0 ? 1 : 0) + (type ? 1 : 0) + (onlyFav ? 1 : 0);

  useEffect(() => {
    if (!type) { setTypeIds(null); return; }
    let alive = true;
    getIdsByType(type).then((s) => alive && setTypeIds(s)).catch(() => { alive && setTypeIds(null); toast("Não consegui carregar esse tipo", "warn"); });
    return () => { alive = false; };
  }, [type]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    const g = gen >= 0 ? GENERATIONS[gen] : null;
    return list.filter((p) =>
      (!s || p.name.includes(s) || displayName(p.name).toLowerCase().includes(s) || String(p.id).startsWith(s)) &&
      (!g || (p.id >= g.from && p.id <= g.to)) &&
      (!type || !typeIds || typeIds.has(p.id)) &&
      (!onlyFav || favs.has(p.id))
    );
  }, [list, q, gen, type, typeIds, onlyFav, favs]);

  const resetScroll = () => { setSel(0); scroller.current?.scrollTo({ top: 0 }); };
  const onSearch = (v: string) => { setQ(v); resetScroll(); };
  const clearFilters = () => { setGen(-1); setType(""); setOnlyFav(false); resetScroll(); };

  const current = filtered[sel];

  useEffect(() => {
    if (!current) return;
    let alive = true;
    const t = setTimeout(() => {
      getDetail(current.id).then((d) => {
        if (!alive) return;
        setDetail(d);
        // aquece os vizinhos da lista para a próxima navegação ser instantânea
        [filtered[sel - 1], filtered[sel + 1]].forEach((n) => n && prefetch(n.id));
      }).catch(() => {});
    }, 120);
    return () => { alive = false; clearTimeout(t); };
  }, [current?.id]);

  // link de time compartilhado: /?time=Nome:1,4,7
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("time");
    if (!raw) return;
    history.replaceState(null, "", window.location.pathname);
    const [name, ids] = raw.split(":");
    const members = (ids ?? "").split(",").map(Number).filter((n) => n >= 1 && n <= 1025).slice(0, 6);
    if (!members.length) return;
    confirm({
      title: `Importar o time “${(name || "Time").slice(0, 24)}”?`,
      message: `${members.length} Pokémon serão adicionados como um novo time.`,
      confirmLabel: "Importar",
    }).then((ok) => { if (ok) { teams.importTeam(name || "Time importado", members); toast("Time importado"); setTeamsOpen(true); } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const move = useCallback((d: number) => {
    setSel((s) => {
      const n = Math.min(Math.max(s + d, 0), Math.max(filtered.length - 1, 0));
      if (n !== s) sfx.move();
      return n;
    });
  }, [filtered.length]);

  // mantém o item selecionado visível
  useEffect(() => {
    const el = scroller.current; if (!el) return;
    const top = sel * ROW, bottom = top + ROW;
    if (top < el.scrollTop) el.scrollTo({ top, behavior: "smooth" });
    else if (bottom > el.scrollTop + el.clientHeight) el.scrollTo({ top: bottom - el.clientHeight, behavior: "smooth" });
  }, [sel]);

  useEffect(() => {
    const onResize = () => setVh(scroller.current?.clientHeight ?? 800);
    onResize(); window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [list.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const typing = tag === "INPUT";
      if (tag === "SELECT" && !open && !teamsOpen) return; // setas escolhem a opção, não movem a lista
      if (teamsOpen) {
        if (e.key === "Escape") { sfx.back(); setTeamsOpen(false); }
        return;
      }
      if (open) {
        if (e.key === "Escape" || e.key === "Backspace" && !typing) { sfx.back(); setOpen(false); }
        return;
      }
      if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
      else if (e.key === "PageDown") { e.preventDefault(); move(10); }
      else if (e.key === "PageUp") { e.preventDefault(); move(-10); }
      else if (e.key === "Enter" && current) { sfx.select(); setOpen(true); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, teamsOpen, move, current]);

  useEffect(() => { if (open && detail) playCry(detail.cry); }, [open, detail?.id]);
  useEffect(() => { if (jumping && detail && current && detail.id === current.id) setJumping(false); }, [jumping, detail, current]);

  const openEvolution = (id: number) => {
    const idx = list.findIndex((p) => p.id === id);
    if (idx < 0 || id === current?.id) return;
    sfx.select();
    showInFullList(); setJumping(true); setSel(idx);
  };

  const first = Math.max(Math.floor(scrollTop / ROW) - 6, 0);
  const last = Math.min(Math.ceil((scrollTop + vh) / ROW) + 6, filtered.length);

  return (
    <main className="dex">
      <div className="grain" aria-hidden />
      <aside className="rail">
        <header className="rail-head">
          <span className="eyebrow">Caderno de campo</span>
          <h1>Registro de<br />Pesquisa</h1>
          <div className="count">{list.length ? `${filtered.length} / ${list.length}` : "—"}</div>
          <input
            className="search" placeholder="Buscar nome ou nº" value={q}
            onChange={(e) => onSearch(e.target.value)} aria-label="Buscar Pokémon"
          />
          <div className="filters">
            <select value={gen} aria-label="Geração" onChange={(e) => { setGen(Number(e.target.value)); resetScroll(); }}>
              <option value={-1}>Geração</option>
              {GENERATIONS.map((g, i) => <option key={g.n} value={i}>Geração {g.n}</option>)}
            </select>
            <select value={type} aria-label="Tipo" onChange={(e) => { setType(e.target.value); resetScroll(); }}>
              <option value="">Tipo</option>
              {ALL_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
            </select>
            <button className={`fav-toggle ${onlyFav ? "on" : ""}`} aria-pressed={onlyFav}
              onClick={() => { sfx.tab(); setOnlyFav(!onlyFav); resetScroll(); }}>★ Favoritos</button>
            {activeFilters > 0 && <button className="clear" onClick={() => { sfx.back(); clearFilters(); }}>Limpar</button>}
          </div>
        </header>

        <div className="rail-list" ref={scroller} onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}>
          {err && <p className="msg">Não consegui falar com a PokéAPI. Recarregue a página.</p>}
          {!list.length && !err && <p className="msg">Folheando o caderno…</p>}
          {list.length > 0 && filtered.length === 0 && (
            <p className="msg">Nada encontrado com esses filtros.{onlyFav && favs.size === 0 ? " Você ainda não favoritou ninguém — use a ★ na ficha." : ""}</p>
          )}
          <div style={{ height: filtered.length * ROW, position: "relative" }}>
            {sel >= 0 && filtered.length > 0 && (
              <motion.div
                className="marker" aria-hidden
                animate={{ y: sel * ROW }}
                transition={{ type: "spring", stiffness: 520, damping: 38 }}
              />
            )}
            {filtered.slice(first, last).map((p, i) => {
              const idx = first + i;
              return (
                <button
                  key={p.id} className={`row ${idx === sel ? "on" : ""}`}
                  style={{ transform: `translateY(${idx * ROW}px)` }}
                  onClick={() => { if (idx === sel) { sfx.select(); setOpen(true); } else { sfx.move(); setSel(idx); } }}
                  onDoubleClick={() => { sfx.select(); setOpen(true); }}
                >
                  <img src={listSprite(p.id)} alt="" loading="lazy" width={44} height={44} />
                  <span className="num">Nº {pad(p.id)}</span>
                  <span className="nm">{displayName(p.name)}</span>
                  {favs.has(p.id) && <span className="star" aria-label="Favorito">★</span>}
                </button>
              );
            })}
          </div>
        </div>

        <footer className="rail-foot">
          <span className="hint"><kbd>↑</kbd><kbd>↓</kbd> navegar</span>
          <span className="hint"><kbd>Enter</kbd> abrir</span>
          <button className="snd" onClick={() => { sfx.tab(); setTeamsOpen(true); }}>
            Times{teams.teams.length ? ` (${teams.teams.length})` : ""}
          </button>
          <button className="snd" style={{ marginLeft: 0 }} onClick={() => { setSound(!sound); setSoundEnabled(!sound); }}>
            Som: {sound ? "on" : "off"}
          </button>
        </footer>
      </aside>

      <section className="stage">
        <AnimatePresence mode="wait">
          {current && (
            <motion.div
              key={current.id} className="preview"
              initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }}
            >
              <div className="bignum" aria-hidden>{pad(current.id)}</div>
              <motion.img
                className="hero" alt={displayName(current.name)}
                src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${current.id}.png`}
                initial={{ scale: 0.86, rotate: -2 }} animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 160, damping: 14 }}
              />
              <div className="plate">
                <span className="eyebrow">Nº {pad(current.id)}</span>
                <h2>{detail?.id === current.id ? detail.name : displayName(current.name)}</h2>
                <p className="genus">{detail?.id === current.id ? detail.genus : " "}</p>
                <div className="types">
                  {detail?.id === current.id && detail.types.map((t) => (
                    <span key={t} className={`type t-${t}`}>{TYPE_LABEL[t] ?? t}</span>
                  ))}
                </div>
                <button className="cta" onClick={() => { sfx.select(); setOpen(true); }}>Abrir ficha</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <AnimatePresence>
        {open && detail && current && (detail.id === current.id || jumping) && (
          <Ficha
            key="ficha" detail={detail} loading={detail.id !== current.id} onPickEvolution={openEvolution} onClose={() => { sfx.back(); setOpen(false); }}
            isFav={favs.has(detail.id)} onToggleFav={() => { toggleFav(detail.id); sfx.tab(); toast(favs.has(detail.id) ? `${detail.name} saiu dos favoritos` : `${detail.name} favoritado`); }}
            teamName={teams.active?.name}
            inTeam={!!teams.active?.members.includes(detail.id)}
            onAddTeam={() => addToTeam(detail.id, detail.name)}
            onRemoveTeam={() => { if (teams.active) { sfx.back(); teams.removeMember(teams.active.id, detail.id); toast(`${detail.name} saiu do time`); } }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {teamsOpen && <Teams key="teams" api={teams} list={list} onClose={() => { sfx.back(); setTeamsOpen(false); }} onPick={goTo} />}
      </AnimatePresence>

    </main>
  );
}
