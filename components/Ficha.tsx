"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { type Detail, type Variety, STAT_LABEL, TYPE_LABEL, getVarieties, getVariety, varietyLabel, displayName } from "@/lib/pokeapi";
import { sfx, playCry } from "@/lib/sound";

const artwork = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
const pad =(n: number) => String(n).padStart(3, "0");
const TABS = ["Registro", "Atributos", "Evolução", "Habilidades"] as const;

type Props = {
  detail: Detail; onClose: () => void;
  teamName?: string; inTeam: boolean; onAddTeam: () => void; onRemoveTeam: () => void;
  loading?: boolean; onPickEvolution: (id: number) => void;
  isFav: boolean; onToggleFav: () => void;
};

export default function Ficha({ detail: d, onClose, teamName, inTeam, onAddTeam, onRemoveTeam, loading, onPickEvolution, isFav, onToggleFav }: Props) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Registro");
  const [setKey, setSetKey] = useState(d.sprites[0]?.key);
  const [back, setBack] = useState(false);
  const [shiny, setShiny] = useState(false);
  const rightRef = useRef<HTMLDivElement>(null);

  // formas alternativas (mega, regionais…): carregadas sob demanda e sobrepõem os dados da forma base
  const [forms, setForms] = useState<{ name: string; url: string; label: string }[]>([]);
  const [formName, setFormName] = useState<string | null>(null);
  const [variety, setVariety] = useState<Variety | null>(null);

  // ao trocar de Pokémon (clique numa evolução) volta para o início da ficha
  useEffect(() => {
    setTab("Registro"); setSetKey(d.sprites[0]?.key); setBack(false); setShiny(false);
    setFormName(null); setVariety(null); setForms([]);
    rightRef.current?.scrollTo({ top: 0 });
    let alive = true;
    getVarieties(d.id).then((vs) => {
      if (!alive) return;
      const base = vs.find((v) => v.isDefault)?.name ?? "";
      setForms(vs.filter((v) => !v.isDefault).map((v) => ({ name: v.name, url: v.url, label: varietyLabel(base, v.name) })));
    }).catch(() => {});
    return () => { alive = false; };
  }, [d.id]);

  const pickForm = (f: { name: string; url: string; label: string } | null) => {
    sfx.tab();
    setBack(false); setShiny(false);
    if (!f) { setFormName(null); setVariety(null); setSetKey(d.sprites[0]?.key); return; }
    setFormName(f.name);
    getVariety(f.url, f.label).then((v) => { setVariety(v); setSetKey(v.sprites[0]?.key); }).catch(() => setFormName(null));
  };

  const types = variety?.types ?? d.types;
  const stats = variety?.stats ?? d.stats;
  const height = variety?.height ?? d.height;
  const weight = variety?.weight ?? d.weight;
  const sprites = variety?.sprites ?? d.sprites;
  const cry = variety?.cry ?? d.cry;

  const set = sprites.find((s) => s.key === setKey) ?? sprites[0];
  const groups = useMemo(() => {
    const m = new Map<string, typeof sprites>();
    sprites.forEach((s) => m.set(s.group, [...(m.get(s.group) ?? []), s]));
    return [...m.entries()];
  }, [sprites]);

  const canBack = !!(shiny ? set?.shinyBack : set?.back);
  const canShiny = !!(back ? set?.shinyBack : set?.shinyFront);
  const src = set
    ? (shiny ? (back ? set.shinyBack : set.shinyFront) : back ? set.back : set.front) ??
      (shiny ? set.shinyFront : set.front) ?? set.front
    : undefined;
  const pixel = !!set && !["artwork", "home", "dw"].includes(set.key);

  return (
    <motion.div
      className={`ficha ${loading ? "loading" : ""}`} role="dialog" aria-busy={loading} aria-label={`Ficha de ${d.name}`}
      initial={{ clipPath: "polygon(100% 0,100% 0,100% 100%,100% 100%)" }}
      animate={{ clipPath: "polygon(0 0,100% 0,100% 100%,0 100%)" }}
      exit={{ clipPath: "polygon(100% 0,100% 0,100% 100%,100% 100%)" }}
      transition={{ duration: 0.45, ease: [0.7, 0, 0.2, 1] }}
    >
      <button className="close" onClick={onClose} aria-label="Voltar para a lista">← Voltar <kbd>Esc</kbd></button>

      <div className="ficha-left">
        <div className="bignum" aria-hidden>{pad(d.id)}</div>
        <div className="viewer">
          <AnimatePresence mode="wait">
            <motion.img
              key={`${set?.key}-${back}-${shiny}`} src={src} alt={d.name}
              className={pixel ? "pix" : ""}
              initial={{ opacity: 0, y: 14, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}
              onClick={() => playCry(cry)}
            />
          </AnimatePresence>
        </div>

        <div className="toggles">
          <button className={!back ? "on" : ""} onClick={() => { sfx.tab(); setBack(false); }}>Frente</button>
          <button className={back ? "on" : ""} disabled={!set?.back && !set?.shinyBack} onClick={() => { sfx.tab(); setBack(true); }}>Costas</button>
          <button className={shiny ? "on" : ""} disabled={!canShiny} onClick={() => { sfx.tab(); setShiny(!shiny); }}>Shiny</button>
          <button onClick={() => playCry(cry)}>Grito ♪</button>
        </div>

        {forms.length > 0 && (
          <div className="forms" aria-label="Formas alternativas">
            <span className="eyebrow">Formas</span>
            <div className="chips">
              <button className={`chip ${!formName ? "on" : ""}`} onClick={() => pickForm(null)}>Base</button>
              {forms.map((f) => (
                <button key={f.name} className={`chip ${formName === f.name ? "on" : ""}`} onClick={() => pickForm(f)}>{f.label}</button>
              ))}
            </div>
          </div>
        )}

        <div className="games" aria-label="Escolher sprite por jogo">
          {groups.map(([g, items]) => (
            <div key={g} className="game-group">
              <span className="eyebrow">{g}</span>
              <div className="chips">
                {items.map((s) => (
                  <button key={s.key} className={`chip ${s.key === set?.key ? "on" : ""}`}
                    onClick={() => { sfx.tab(); setSetKey(s.key); if (!s.back) setBack(false); }}>
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="ficha-right" ref={rightRef}>
        <header>
          <span className="eyebrow">Nº {pad(d.id)} · {d.genus}</span>
          <h2>{d.name}</h2>
          <div className="types">
            {types.map((t) => <span key={t} className={`type t-${t}`}>{TYPE_LABEL[t] ?? t}</span>)}
          </div>
          <div className="team-actions">
            <button className={`fav ${isFav ? "on" : ""}`} aria-pressed={isFav} onClick={onToggleFav}>{isFav ? "★ Favorito" : "☆ Favoritar"}</button>
            {inTeam
              ? <button className="cta solid" onClick={onRemoveTeam}>✓ No time{teamName ? ` “${teamName}”` : ""} · remover</button>
              : <button className="cta" onClick={onAddTeam}>+ Adicionar ao time{teamName ? ` “${teamName}”` : ""}</button>}
          </div>
        </header>

        <nav className="tabs">
          {TABS.map((t) => (
            <button key={t} className={t === tab ? "on" : ""} onClick={() => { sfx.tab(); setTab(t); }}>
              {t}{t === tab && <motion.i layoutId="tabline" />}
            </button>
          ))}
        </nav>

        <AnimatePresence mode="wait">
          <motion.div key={tab} className="tab-body"
            initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.2 }}>
            {tab === "Registro" && (
              <>
                <p className="entry">{d.entry || "Sem anotações no caderno."}</p>
                <dl className="facts">
                  <div><dt>Altura</dt><dd>{height.toFixed(1)} m</dd></div>
                  <div><dt>Peso</dt><dd>{weight.toFixed(1)} kg</dd></div>
                  <div><dt>Captura</dt><dd>{d.captureRate}/255</dd></div>
                  {d.habitat && <div><dt>Habitat</dt><dd>{d.habitat}</dd></div>}
                </dl>
              </>
            )}
            {tab === "Atributos" && (
              <ul className="stats">
                {stats.map((s, i) => (
                  <li key={s.name}>
                    <span>{STAT_LABEL[s.name] ?? s.name}</span>
                    <b>{s.value}</b>
                    <div className="bar"><motion.div
                      initial={{ width: 0 }} animate={{ width: `${Math.min(s.value / 200, 1) * 100}%` }}
                      transition={{ delay: 0.08 * i, duration: 0.6, ease: "easeOut" }} /></div>
                  </li>
                ))}
                <li className="total"><span>Total</span><b>{stats.reduce((a, s) => a + s.value, 0)}</b></li>
              </ul>
            )}
            {tab === "Evolução" && (
              <div className="evo">
                {d.evolutions.length <= 1 && d.evolutions[0]?.length === 1 && <p className="entry">Este Pokémon não evolui.</p>}
                {d.evolutions.map((stage, i) => (
                  <div key={i} className="stage-col">
                    {stage.map((e) => (
                      <motion.button key={e.id} className={`evo-card ${e.id === d.id ? "on" : ""}`}
                        disabled={e.id === d.id} aria-current={e.id === d.id}
                        title={e.id === d.id ? "Você está aqui" : `Ver ${displayName(e.name)}`}
                        onClick={() => onPickEvolution(e.id)}
                        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * i }}>
                        <img src={artwork(e.id)} alt="" />
                        <span className="nm">{displayName(e.name)}</span>
                        <span className="eyebrow">{e.trigger || (i === 0 ? "Forma inicial" : " ")}</span>
                      </motion.button>
                    ))}
                  </div>
                ))}
              </div>
            )}
            {tab === "Habilidades" && (
              <ul className="abil">
                {d.abilities.map((a) => (
                  <li key={a.name}>
                    <h3>{a.name}{a.hidden && <span className="eyebrow"> · oculta</span>}</h3>
                    <p>{a.text}</p>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
