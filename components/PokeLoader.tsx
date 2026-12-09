/** Pokébola girando, inteira, com o botão central pulsando. Só CSS, sem JS. */
export default function PokeLoader({ size = 64, label }: { size?: number; label?: string }) {
  return (
    <div className="pokeloader" role="status" aria-live="polite">
      <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden>
        <g className="pl-spin">
          <circle cx="32" cy="32" r="28" fill="#f8f4e8" />
          <path d="M4 32a28 28 0 0 1 56 0z" fill="#e9a825" />
          <circle cx="32" cy="32" r="28" fill="none" stroke="#0f1320" strokeWidth="3" />
          <path d="M4 32h56" stroke="#0f1320" strokeWidth="3" />
          <circle className="pl-btn" cx="32" cy="32" r="7" fill="#f8f4e8" stroke="#0f1320" strokeWidth="3" />
        </g>
      </svg>
      {label && <span className="pl-label">{label}</span>}
    </div>
  );
}