"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { getList, getDetail, listSprite, TYPE_LABEL, displayName, prefetch, getIdsByType, GENERATIONS, ALL_TYPES, type ListItem, type Detail } from "@/lib/pokeapi";
import { sfx, playCry, setSoundEnabled } from "@/lib/sound";
import Ficha from "./Ficha";
import Teams from "./Teams";
import PokeLoader from "./PokeLoader";
import { useForms } from "@/lib/forms";
import { useFeedback } from "./Feedback";
import { useTeams } from "@/lib/teams";
import { useFavorites } from "@/lib/favorites";

const pad = (n: number) => String(n).padStart(3, "0");
const ROW = 64;

export default function Dex() {
  const [list, setList] = useState<ListItem[]>([]);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const [open, setOpen] = useState(false);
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
  const fx = useForms(current?.id);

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

  const openEvolution = (id: number) => {
    const idx = list.findIndex((p) => p.id === id);
    if (idx < 0 || id === current?.id) return;
    sfx.select();
    showInFullList(); setSel(idx);
  };

  const first = Math.max(Math.floor(scrollTop / ROW) - 6, 0);
  const last = Math.min(Math.ceil((scrollTop + vh) / ROW) + 6, filtered.length);

  const filterLabel = [
    gen >= 0 ? `Geração ${GENERATIONS[gen].n}` : "",
    type ? TYPE_LABEL[type] : "",
    onlyFav ? "Favoritos" : "",
  ].filter(Boolean).join(" · ") || "Todos os Pokémon";

  const dd = detail && current && detail.id === current.id ? detail : null;
  // forma escolhida (Mega, Gigantamax…) sobrepõe os dados da forma base
  const v = dd ? fx.variety : null;
  const shownTypes = v?.types ?? dd?.types;
  const shownWeight = v?.weight ?? dd?.weight;
  const shownHeight = v?.height ?? dd?.height;
  const total = (v?.stats ?? dd?.stats ?? []).reduce((a, s) => a + s.value, 0);
  const vArt = v ? (v.sprites.find((s) => s.key === "artwork") ?? v.sprites.find((s) => s.key === "home") ?? v.sprites[0]) : null;
  const artSrc = vArt?.front ?? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${current?.id}.png`;
  const artPix = !!vArt && !["artwork", "home", "dw"].includes(vArt.key);
  const evoIds = dd ? Array.from(new Map(dd.evolutions.flat().map((e) => [e.id, e])).values()) : [];

  return (
    <main className="dex">
      <div className="grain" aria-hidden />

      <header className="hud">
        <div className="brand">
          <svg viewBox="0 0 32 32" aria-hidden>
            <circle cx="16" cy="16" r="14" fill="#f8f4e8" /><path d="M2 16a14 14 0 0 1 28 0z" fill="#e9a825" />
            <circle cx="16" cy="16" r="14" fill="none" stroke="#0f1320" strokeWidth="2" /><path d="M2 16h28" stroke="#0f1320" strokeWidth="2" />
            <circle cx="16" cy="16" r="4.5" fill="#f8f4e8" stroke="#0f1320" strokeWidth="2" />
          </svg>
          Pokédex
        </div>
        <div className="pills">
          <div className="pill"><i /><span>Espécies</span>{list.length || "—"}</div>
          <div className="pill"><i /><span>Favoritos</span>{favs.size}</div>
          <div className="pill"><i /><span>Times</span>{teams.teams.length}</div>
        </div>
        <div className="hud-actions">
          <button className="hud-btn" onClick={() => { sfx.tab(); setTeamsOpen(true); }}>Times</button>
          <button className="hud-btn" aria-pressed={sound} onClick={() => { setSound(!sound); setSoundEnabled(!sound); }}>Som: {sound ? "on" : "off"}</button>
        </div>
      </header>

      <AnimatePresence mode="wait">
        {current ? (
          <motion.section
            key={current.id} className="info" aria-label={`Informações de ${displayName(current.name)}`}
            initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.26, ease: [0.2, 0.7, 0.2, 1] }}
          >
            {!dd && <div className="veil"><PokeLoader size={76} label="Consultando o caderno…" /></div>}
            <div className="banner">
              <h2 className="ribbon name"><small>Nº {pad(current.id)}</small>{dd?.name ?? displayName(current.name)}</h2>
              <div className="types">
                {shownTypes?.map((t) => <span key={t} className={`type t-${t}`}>{TYPE_LABEL[t] ?? t}</span>)}
              </div>
            </div>

            <div className="info-body">
              <div className="frame-col">
                <figure className="frame">
                  <div className="frame-img">
                    <motion.img
                      key={artSrc} className={artPix ? "pix" : ""} alt={displayName(current.name)} src={artSrc}
                      initial={{ scale: 0.88, rotate: -2 }} animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: "spring", stiffness: 160, damping: 14 }}
                    />
                  </div>
                  <figcaption>{v?.label ?? "Forma base"}</figcaption>
                </figure>
                {fx.forms.length > 0 && (
                  <div className="form-chips" aria-label="Formas alternativas">
                    <button className={`fchip ${!fx.formName ? "on" : ""}`} onClick={() => { sfx.tab(); fx.pick(null); }}>Base</button>
                    {fx.forms.map((f) => (
                      <button key={f.name} className={`fchip ${fx.formName === f.name ? "on" : ""}`} onClick={() => { sfx.tab(); fx.pick(f); }}>{f.label}</button>
                    ))}
                  </div>
                )}
              </div>
              <div className="side">
                <div className="measures">
                  <div className="measure" title="Peso">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M5 20h14l-2-11H7z" /><circle cx="12" cy="6" r="2.5" /></svg>
                    <span>{dd && shownWeight != null ? <>{shownWeight.toFixed(1)} <small>kg</small></> : "…"}</span>
                  </div>
                  <div className="measure" title="Altura">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M7 3v18M7 3l-2 2M7 3l2 2M7 21l-2-2M7 21l2-2M12 6h4M12 11h6M12 16h4" /></svg>
                    <span>{dd && shownHeight != null ? <>{shownHeight.toFixed(1)} <small>m</small></> : "…"}</span>
                  </div>
                  <div className="measure txt" title="Habitat">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10z" /><circle cx="12" cy="11" r="2" /></svg>
                    <span>{dd ? dd.habitat ?? "Desconhecido" : "…"}</span>
                  </div>
                  <div className="measure txt" title="Taxa de captura">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><circle cx="12" cy="12" r="2.5" /></svg>
                    <span>{dd ? <>{dd.captureRate}<small>/255 captura</small></> : "…"}</span>
                  </div>
                </div>

                <div className="section">
                  <span className="ribbon">Evolução</span>
                  <div className="slots-row">
                    {evoIds.length > 1 ? evoIds.map((e) => (
                      <div key={e.id} className="evo-item">
                        <button className={`evo-slot ${e.id === current.id ? "on" : ""}`} disabled={e.id === current.id}
                          title={e.id === current.id ? "Você está aqui" : `Ver ${displayName(e.name)}`} aria-label={`Ver ${displayName(e.name)}`} onClick={() => openEvolution(e.id)}>
                          <img src={listSprite(e.id)} alt="" />
                        </button>
                        <small>{e.trigger || "Inicial"}</small>
                      </div>
                    )) : <p className="none">{dd ? "Não evolui" : "…"}</p>}
                  </div>
                </div>

                <div className="section">
                  <span className="ribbon">Habilidades</span>
                  <ul className="abils">
                    {dd?.abilities.map((a) => (
                      <li key={a.name}>
                        <strong>{a.name}</strong>{a.hidden && <small>oculta</small>}
                        {a.text && <p>{a.text}</p>}
                      </li>
                    ))}
                    {!dd && <li>…</li>}
                  </ul>
                </div>

                <button className="open-btn" onClick={() => { sfx.select(); setOpen(true); }}>
                  Ver atributos e sprites <kbd>Enter</kbd>
                </button>
              </div>
            </div>
            <div className="desc">
              <p>{dd ? dd.entry || "Sem anotações no caderno." : "Consultando o caderno…"}</p>
              <div className="power">
                <span className="eyebrow">Poder base</span>
                <div className="row2">
                  <div className="meter" style={{ flex: 1 }}><motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(total / 720, 1) * 100}%` }} transition={{ duration: 0.5 }} /></div>
                  <b>{dd ? total : "—"}</b>
                </div>
              </div>
            </div>
          </motion.section>
        ) : <section className="info" />}
      </AnimatePresence>

      <aside className="list">
        <div className="list-head">
          <p className="ribbon">{filterLabel} <small style={{ opacity: .6, fontWeight: 500 }}>· {filtered.length}</small></p>
          <div className="searchbar">
            <input className="search" placeholder="Buscar nome ou nº" value={q}
              onChange={(e) => onSearch(e.target.value)} aria-label="Buscar Pokémon" />
          </div>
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
        </div>

        <div className="list-scroll" ref={scroller} onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}>
          {err && <p className="msg">Não consegui falar com a PokéAPI. Recarregue a página.</p>}
          {!list.length && !err && <div className="msg"><PokeLoader size={52} label="Folheando o caderno…" /></div>}
          {list.length > 0 && filtered.length === 0 && (
            <p className="msg">Nada encontrado com esses filtros.{onlyFav && favs.size === 0 ? " Você ainda não favoritou ninguém — use a ★ na ficha." : ""}</p>
          )}
          <div className="list-inner" style={{ height: filtered.length * ROW }}>
            {filtered.length > 0 && (
              <motion.div className="marker" aria-hidden animate={{ y: sel * ROW }} transition={{ type: "spring", stiffness: 520, damping: 38 }} style={{ top: 0 }} />
            )}
            {filtered.slice(first, last).map((p, i) => {
              const idx = first + i;
              return (
                <button
                  key={p.id} className={`row ${idx === sel ? "on" : ""}`} style={{ top: idx * ROW + 4 }}
                  onClick={() => { if (idx === sel) { sfx.select(); setOpen(true); } else { sfx.move(); setSel(idx); } }}
                  onDoubleClick={() => { sfx.select(); setOpen(true); }}
                >
                  <span className="pic"><img src={listSprite(p.id)} alt="" loading="lazy" width={42} height={42} /></span>
                  <span className="meta">
                    <span className="num">Nº {pad(p.id)}</span>
                    <span className="nm">{displayName(p.name)}</span>
                  </span>
                  {favs.has(p.id) && <span className="star" aria-label="Favorito">★</span>}
                </button>
              );
            })}
          </div>
        </div>
        <div className="list-foot">
          <span><kbd>↑</kbd><kbd>↓</kbd> ordem numérica</span>
          <span><kbd>Enter</kbd> ficha completa</span>
        </div>
      </aside>

      <AnimatePresence>
        {open && detail && current && detail.id === current.id && (
          <Ficha
            key="ficha" detail={detail} onClose={() => { sfx.back(); setOpen(false); }}
            forms={fx.forms} formName={fx.formName} variety={fx.variety} onPickForm={fx.pick}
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