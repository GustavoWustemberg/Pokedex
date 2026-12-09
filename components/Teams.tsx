"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { listSprite, displayName, getTypes, damageTaken, ALL_TYPES, TYPE_LABEL, type ListItem } from "@/lib/pokeapi";
import { TEAM_MAX, type Team } from "@/lib/teams";
import { sfx } from "@/lib/sound";
import { useFeedback } from "./Feedback";
import PokeLoader from "./PokeLoader";

type Api = ReturnType<typeof import("@/lib/teams").useTeams>;

/** Fraquezas compartilhadas: tipos que acertam ≥2 membros em cheio (×2 ou mais). */
function Analysis({ members }: { members: number[] }) {
  const [types, setTypes] = useState<string[][] | null>(null);
  const key = members.join(",");

  useEffect(() => {
    let alive = true;
    setTypes(null);
    if (!members.length) return;
    Promise.all(members.map(getTypes)).then((t) => alive && setTypes(t)).catch(() => {});
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (members.length < 2) return null;
  if (!types) return <div className="analysis"><PokeLoader size={28} label="Analisando…" /></div>;

  const weak = ALL_TYPES
    .map((atk) => ({ atk, n: types.filter((t) => damageTaken(t)[atk] >= 2).length }))
    .filter((x) => x.n >= 2)
    .sort((a, b) => b.n - a.n);

  return (
    <div className="analysis">
      <span className="eyebrow">Fraquezas em comum</span>
      {weak.length ? (
        <div className="types">
          {weak.map((w) => <span key={w.atk} className={`type t-${w.atk}`}>{TYPE_LABEL[w.atk]} ×{w.n}</span>)}
        </div>
      ) : <p>Nenhum tipo acerta dois Pokémon em cheio. Time equilibrado.</p>}
    </div>
  );
}

export default function Teams({
  api, list, onClose, onPick,
}: { api: Api; list: ListItem[]; onClose: () => void; onPick: (id: number) => void }) {
  const { confirm, toast } = useFeedback();
  const nameOf = (id: number) => { const p = list.find((x) => x.id === id); return p ? displayName(p.name) : `#${id}`; };

  const copyLink = async (t: Team) => {
    const url = `${location.origin}/?time=${encodeURIComponent(t.name.replace(/[:,]/g, " "))}:${t.members.join(",")}`;
    try { await navigator.clipboard.writeText(url); toast("Link do time copiado"); }
    catch { toast("Não consegui copiar o link", "warn"); }
  };

  return (
    <motion.aside
      className="teams" role="dialog" aria-label="Times"
      initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
      transition={{ duration: 0.35, ease: [0.7, 0, 0.2, 1] }}
    >
      <header>
        <div>
          <span className="eyebrow">Salvo neste navegador</span>
          <h2>Times</h2>
        </div>
        <button className="x" onClick={onClose}>Fechar <kbd>Esc</kbd></button>
      </header>

      <div className="teams-body">
        {api.teams.length === 0 && (
          <p className="empty">Nenhum time ainda. Crie um e adicione Pokémon pela ficha.</p>
        )}
        {api.teams.map((t: Team) => (
          <section key={t.id} className={`team ${api.active?.id === t.id ? "on" : ""}`}>
            <div className="team-head">
              <input
                value={t.name} aria-label="Nome do time" maxLength={24}
                onChange={(e) => api.rename(t.id, e.target.value)}
                onFocus={() => api.setActive(t.id)}
              />
              <span className="eyebrow">{t.members.length}/{TEAM_MAX}</span>
              {api.active?.id !== t.id && (
                <button className="mini" onClick={() => { sfx.tab(); api.setActive(t.id); }}>Usar</button>
              )}
              {t.members.length > 0 && <button className="mini" onClick={() => { sfx.tab(); copyLink(t); }}>Copiar link</button>}
              <button className="mini danger" onClick={async () => {
                const ok = await confirm({
                  title: `Apagar “${t.name}”?`,
                  message: t.members.length ? `Os ${t.members.length} Pokémon deste time serão removidos. Não dá para desfazer.` : "Não dá para desfazer.",
                  confirmLabel: "Apagar time", danger: true,
                });
                if (ok) { api.remove(t.id); toast(`“${t.name}” foi apagado`, "warn"); }
              }}>Apagar</button>
            </div>
            <ul className="slots">
              {Array.from({ length: TEAM_MAX }).map((_, i) => {
                const pid = t.members[i];
                return (
                  <li key={i} className={pid ? "" : "empty-slot"}>
                    {pid ? (
                      <>
                        <button className="slot-main" onClick={() => onPick(pid)} title="Ver na Pokédex">
                          <img src={listSprite(pid)} alt="" />
                          <span>{nameOf(pid)}</span>
                        </button>
                        <button className="rm" aria-label={`Remover ${nameOf(pid)}`}
                          onClick={() => { sfx.back(); api.removeMember(t.id, pid); }}>×</button>
                      </>
                    ) : <span className="eyebrow">Vazio</span>}
                  </li>
                );
              })}
            </ul>
            <Analysis members={t.members} />
          </section>
        ))}
      </div>

      <footer>
        <button className="cta" onClick={() => { sfx.select(); api.create(); }}>+ Novo time</button>
      </footer>
    </motion.aside>
  );
}
