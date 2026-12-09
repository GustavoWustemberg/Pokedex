"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  type Detail, type Variety, STAT_LABEL, TYPE_LABEL, ALL_TYPES,
  getVarieties, getVariety, varietyLabel, damageTaken,
} from "@/lib/pokeapi";
import { sfx, playCry } from "@/lib/sound";

const pad = (n: number) => String(n).padStart(3, "0");
// O Registro (descrição, medidas, habitat, captura) já está no cartão da tela principal,
// então a ficha completa só mostra o que o cartão não tem.
const mult = (m: number) => (m === 0.5 ? "1/2" : m === 0.25 ? "1/4" : String(m));

type Props = {
  detail: Detail; onClose: () => void;
  teamName?: string; inTeam: boolean; onAddTeam: () => void; onRemoveTeam: () => void;
  isFav: boolean; onToggleFav: () => void;
};

export default function Ficha({ detail: d, onClose, teamName, inTeam, onAddTeam, onRemoveTeam, isFav, onToggleFav }: Props) {
  const [setKey, setSetKey] = useState(d.sprites[0]?.key);
  const [back, setBack] = useState(false);
  const [shiny, setShiny] = useState(false);
  const dataRef = useRef<HTMLDivElement>(null);

  // formas alternativas (mega, regionais…): carregadas sob demanda e sobrepõem os dados da forma base
  const [forms, setForms] = useState<{ name: string; url: string; label: string }[]>([]);
  const [formName, setFormName] = useState<string | null>(null);
  const [variety, setVariety] = useState<Variety | null>(null);

  // ao trocar de Pokémon (clique numa evolução) volta para o início da ficha
  useEffect(() => {
    setSetKey(d.sprites[0]?.key); setBack(false); setShiny(false);
    setFormName(null); setVariety(null); setForms([]);
    dataRef.current?.scrollTo({ top: 0 });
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
  const sprites = variety?.sprites ?? d.sprites;
  const cry = variety?.cry ?? d.cry;

  const set = sprites.find((s) => s.key === setKey) ?? sprites[0];
  const groups = useMemo(() => {
    const m = new Map<string, typeof sprites>();
    sprites.forEach((s) => m.set(s.group, [...(m.get(s.group) ?? []), s]));
    return [...m.entries()];
  }, [sprites]);

  const canShiny = !!(back ? set?.shinyBack : set?.shinyFront);
  const src = set
    ? (shiny ? (back ? set.shinyBack : set.shinyFront) : back ? set.back : set.front) ??
      (shiny ? set.shinyFront : set.front) ?? set.front
    : undefined;
  const pixel = !!set && !["artwork", "home", "dw"].includes(set.key);

  // efetividade defensiva (acompanha a forma escolhida)
  const dmg = useMemo(() => damageTaken(types), [types]);
  const weak = ALL_TYPES.filter((t) => dmg[t] > 1);
  const resist = ALL_TYPES.filter((t) => dmg[t] > 0 && dmg[t] < 1);
  const immune = ALL_TYPES.filter((t) => dmg[t] === 0);

  const total = stats.reduce((a, s) => a + s.value, 0);
  const caption = variety ? `${d.name} · ${variety.label}` : d.name;

  return (
    <motion.div
      className="ficha" role="dialog" aria-label={`Ficha completa de ${d.name}`}
      initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }}
      transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
    >
      <header className="ficha-bar">
        <button className="close" onClick={onClose} aria-label="Voltar para a lista">← Voltar <kbd>Esc</kbd></button>
        <h2 className="ribbon name"><small>Nº {pad(d.id)}</small>{d.name}{variety && <small className="form-tag">{variety.label}</small>}</h2>
        <div className="types">
          {types.map((t) => <span key={t} className={`type t-${t}`}>{TYPE_LABEL[t] ?? t}</span>)}
        </div>
        <div className="bar-actions">
          <button className={`hud-btn ${isFav ? "on" : ""}`} aria-pressed={isFav} onClick={onToggleFav}>{isFav ? "★ Favorito" : "☆ Favoritar"}</button>
          {inTeam
            ? <button className="hud-btn on" onClick={onRemoveTeam}>✓ No time{teamName ? ` “${teamName}”` : ""}</button>
            : <button className="hud-btn" onClick={onAddTeam}>+ Time{teamName ? ` “${teamName}”` : ""}</button>}
        </div>
      </header>

      <div className="ficha-main">
        <section className="viewer-card" aria-label="Visualizador de sprites">
          <div className="bignum" aria-hidden>{pad(d.id)}</div>
          <div className="viewer">
            <AnimatePresence mode="wait">
              <motion.img
                key={`${set?.key}-${back}-${shiny}`} src={src} alt={caption}
                className={pixel ? "pix" : ""}
                initial={{ opacity: 0, y: 14, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}
                onClick={() => playCry(cry)}
              />
            </AnimatePresence>
          </div>

          <div className="viewer-controls">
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
        </section>

        <section className="data-card" aria-label="Atributos">
          <h3 className="ribbon">Atributos base</h3>
          <div className="data-body" ref={dataRef}>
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
              <li className="total"><span>Total</span><b>{total}</b></li>
            </ul>

            <div className="matchups">
              <h3 className="ribbon">Efetividade dos ataques</h3>
              {([["Fraco contra", weak], ["Resiste a", resist], ["Imune a", immune]] as const).map(([label, list]) =>
                list.length > 0 && (
                  <div key={label} className="matchup-row">
                    <span className="eyebrow">{label}</span>
                    <div className="types">
                      {list.map((t) => (
                        <span key={t} className={`type t-${t}`}>{TYPE_LABEL[t]}{dmg[t] !== 0 && <b> ×{mult(dmg[t])}</b>}</span>
                      ))}
                    </div>
                  </div>
                )
              )}
            </div>
          </div>        </section>
      </div>
    </motion.div>
  );
}
