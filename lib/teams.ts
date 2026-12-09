"use client";

import { useCallback, useEffect, useState } from "react";

export type Team = { id: string; name: string; members: number[] };
type State = { teams: Team[]; active: string };

const KEY = "pokedex.teams.v1";
export const TEAM_MAX = 6;

/** Link de compartilhamento: `/?time=Nome:1,4,7` (até 6 ids válidos de 1 a 1025). */
export function buildTeamLink(origin: string, name: string, members: number[]): string {
  const safe = name.replace(/[:,]/g, " ").trim() || "Time";
  return `${origin}/?time=${encodeURIComponent(safe)}:${members.join(",")}`;
}
export function parseTeamLink(raw: string | null): { name: string; members: number[] } | null {
  if (!raw) return null;
  const i = raw.indexOf(":");
  if (i < 0) return null;
  const name = raw.slice(0, i).trim().slice(0, 24) || "Time importado";
  const members = raw.slice(i + 1).split(",").map(Number)
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 1025)
    .filter((n, idx, all) => all.indexOf(n) === idx)
    .slice(0, TEAM_MAX);
  return members.length ? { name, members } : null;
}

const uid = () => Math.random().toString(36).slice(2, 9);

export function useTeams() {
  const [state, setState] = useState<State>({ teams: [], active: "" });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (Array.isArray(s?.teams)) setState({ teams: s.teams, active: s.active ?? s.teams[0]?.id ?? "" });
      }
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(state));
  }, [state, ready]);

  const active = state.teams.find((t) => t.id === state.active) ?? state.teams[0];

  const create = useCallback((name?: string) => {
    setState((s) => {
      const t: Team = { id: uid(), name: name?.trim() || `Time ${s.teams.length + 1}`, members: [] };
      return { teams: [...s.teams, t], active: t.id };
    });
  }, []);
  const rename = useCallback((id: string, name: string) =>
    setState((s) => ({ ...s, teams: s.teams.map((t) => (t.id === id ? { ...t, name } : t)) })), []);
  const remove = useCallback((id: string) =>
    setState((s) => {
      const teams = s.teams.filter((t) => t.id !== id);
      return { teams, active: s.active === id ? teams[0]?.id ?? "" : s.active };
    }), []);
  const importTeam = useCallback((name: string, members: number[]) => {
    setState((s) => {
      const t: Team = { id: uid(), name: name.trim().slice(0, 24) || "Time importado", members: members.slice(0, TEAM_MAX) };
      return { teams: [...s.teams, t], active: t.id };
    });
  }, []);
  const setActive = useCallback((id: string) => setState((s) => ({ ...s, active: id })), []);

  /** Adiciona ao time ativo (cria "Time 1" se não houver nenhum). */
  const add = useCallback((pid: number): "ok" | "full" | "dup" => {
    let result: "ok" | "full" | "dup" = "ok";
    setState((s) => {
      let teams = s.teams, activeId = s.active;
      if (!teams.length) {
        const t: Team = { id: uid(), name: "Time 1", members: [] };
        teams = [t]; activeId = t.id;
      }
      const cur = teams.find((t) => t.id === activeId) ?? teams[0];
      if (cur.members.includes(pid)) { result = "dup"; return s; }
      if (cur.members.length >= TEAM_MAX) { result = "full"; return s; }
      return {
        teams: teams.map((t) => (t.id === cur.id ? { ...t, members: [...t.members, pid] } : t)),
        active: cur.id,
      };
    });
    return result;
  }, []);
  const removeMember = useCallback((teamId: string, pid: number) =>
    setState((s) => ({
      ...s,
      teams: s.teams.map((t) => (t.id === teamId ? { ...t, members: t.members.filter((m) => m !== pid) } : t)),
    })), []);

  return { teams: state.teams, active, create, rename, remove, setActive, add, removeMember, importTeam };
}
