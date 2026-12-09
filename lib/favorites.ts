"use client";

import { useCallback, useEffect, useState } from "react";

const KEY = "pokedex.favs.v1";

export function useFavorites() {
  const [favs, setFavs] = useState<Set<number>>(new Set());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setFavs(new Set(JSON.parse(raw) as number[]));
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify([...favs]));
  }, [favs, ready]);

  const toggle = useCallback((id: number) => {
    setFavs((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  }, []);

  return { favs, toggle };
}
