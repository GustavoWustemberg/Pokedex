"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { sfx } from "@/lib/sound";

type ToastKind = "ok" | "warn";
type ToastItem = { id: number; msg: string; kind: ToastKind };
type ConfirmOpts = { title: string; message?: string; confirmLabel?: string; cancelLabel?: string; danger?: boolean };
type Pending = ConfirmOpts & { resolve: (v: boolean) => void };

type Api = {
  toast: (msg: string, kind?: ToastKind) => void;
  confirm: (opts: ConfirmOpts) => Promise<boolean>;
};

const Ctx = createContext<Api | null>(null);

export function useFeedback() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useFeedback precisa do <FeedbackProvider>");
  return c;
}

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [pending, setPending] = useState<Pending | null>(null);
  const seq = useRef(0);

  const toast = useCallback((msg: string, kind: ToastKind = "ok") => {
    const id = ++seq.current;
    setToasts((t) => [...t.slice(-2), { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
  }, []);

  const confirm = useCallback(
    (opts: ConfirmOpts) => new Promise<boolean>((resolve) => setPending({ ...opts, resolve })),
    []
  );

  const answer = useCallback((v: boolean) => {
    setPending((p) => { p?.resolve(v); return null; });
    v ? sfx.select() : sfx.back();
  }, []);

  // enquanto o diálogo está aberto, ele captura o teclado (Esc não fecha o que está por baixo)
  useEffect(() => {
    if (!pending) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); answer(false); }
      else if (e.key === "Enter") { e.preventDefault(); e.stopImmediatePropagation(); answer(true); }
      else if (e.key === "Tab") { /* foco fica preso nos dois botões */
        const btns = Array.from(document.querySelectorAll<HTMLButtonElement>(".dialog button"));
        if (!btns.length) return;
        const i = btns.indexOf(document.activeElement as HTMLButtonElement);
        e.preventDefault();
        btns[(i + (e.shiftKey ? -1 : 1) + btns.length) % btns.length].focus();
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") e.stopImmediatePropagation();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [pending, answer]);

  return (
    <Ctx.Provider value={{ toast, confirm }}>
      {children}

      <div className="toasts" aria-live="polite">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id} layout role="status" className={`toast ${t.kind}`}
              initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }}
              transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}
            >
              <i aria-hidden />
              {t.msg}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {pending && (
          <motion.div
            className="dialog-wrap" key="dialog"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onMouseDown={(e) => { if (e.target === e.currentTarget) answer(false); }}
          >
            <motion.div
              className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-t"
              initial={{ y: 24, clipPath: "polygon(0 0,0 0,0 100%,0 100%)" }}
              animate={{ y: 0, clipPath: "polygon(0 0,100% 0,100% 100%,0 100%)" }}
              exit={{ y: 12, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.7, 0, 0.2, 1] }}
            >
              <span className="eyebrow">Confirmação</span>
              <h3 id="dlg-t">{pending.title}</h3>
              {pending.message && <p>{pending.message}</p>}
              <div className="dialog-actions">
                <button autoFocus={!pending.danger} onClick={() => answer(false)}>{pending.cancelLabel ?? "Cancelar"}</button>
                <button className={pending.danger ? "danger" : "primary"} autoFocus={pending.danger}
                  onClick={() => answer(true)}>{pending.confirmLabel ?? "Confirmar"}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Ctx.Provider>
  );
}
