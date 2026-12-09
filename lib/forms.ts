"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getVarieties, getVariety, isCosmeticForm, varietyLabel, type Variety } from "./pokeapi";

export type FormOpt = { name: string; url: string; label: string };

/** Formas alternativas (Mega, Gigantamax, regionais…) do Pokémon selecionado. O estado fica no Dex
 *  para que o cartão principal e a ficha completa mostrem sempre a mesma forma. */
export function useForms(id?: number) {
  const [forms, setForms] = useState<FormOpt[]>([]);
  const [formName, setFormName] = useState<string | null>(null);
  const [variety, setVariety] = useState<Variety | null>(null);
  const idRef = useRef(id);
  idRef.current = id;

  useEffect(() => {
    setForms([]); setFormName(null); setVariety(null);
    if (!id) return;
    let alive = true;
    const t = setTimeout(() => {
      getVarieties(id).then((vs) => {
        if (!alive) return;
        const base = vs.find((v) => v.isDefault)?.name ?? "";
        setForms(vs.filter((v) => !v.isDefault && !isCosmeticForm(v.name)).map((v) => ({ name: v.name, url: v.url, label: varietyLabel(base, v.name) })));
      }).catch(() => {});
    }, 150); // mesma espera da seleção: não busca a cada tecla ao rolar a lista
    return () => { alive = false; clearTimeout(t); };
  }, [id]);

  const pick = useCallback((f: FormOpt | null) => {
    if (!f) { setFormName(null); setVariety(null); return; }
    const mine = idRef.current;
    setFormName(f.name);
    getVariety(f.url, f.label)
      .then((v) => { if (idRef.current === mine) setVariety(v); })
      .catch(() => setFormName(null));
  }, []);

  return { forms, formName, variety, pick };
}
