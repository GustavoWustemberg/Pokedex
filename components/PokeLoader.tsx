/** Pokébola girando, com a tampa abrindo e fechando. Só CSS, sem JS. */
export default function PokeLoader({ size = 64, label }: { size?: number; label?: string }) {
  return (
    <div className="pokeloader" role="status" aria-live="polite">
      <svg viewBox="0 0 64 64" width={size} height={size} style={{ overflow: "visible" }} aria-hidden>
        <g className="pl-spin">
          {/* metade de baixo */}
          <path d="M4 32a28 28 0 0 0 56 0z" fill="#f8f4e8" />
          {/* tampa: gira em torno da dobradiça à esquerda */}
          <g className="pl-lid">
            <path d="M4 32a28 28 0 0 1 56 0z" fill="#e9a825" />
            <path d="M4 32a28 28 0 0 1 56 0" fill="none" stroke="#0f1320" strokeWidth="3" />
          </g>
          <circle cx="32" cy="32" r="28" fill="none" stroke="#0f1320" strokeWidth="3" />
          <path d="M4 32h56" stroke="#0f1320" strokeWidth="3" />
          <circle className="pl-btn" cx="32" cy="32" r="7" fill="#f8f4e8" stroke="#0f1320" strokeWidth="3" />
        </g>
      </svg>
      {label && <span className="pl-label">{label}</span>}
    </div>
  );
}
