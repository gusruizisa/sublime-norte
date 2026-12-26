// Tacita con vapor: celebra el pedido recién hecho. Solo CSS, se apaga con "reducir movimiento".
export function TazaVapor({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={`taza-vapor ${className}`} aria-hidden="true">
      <g stroke="#cbd3cf" strokeWidth="2.5" fill="none" strokeLinecap="round">
        <path d="M22 22 q-4 -5 0 -10 q4 -5 0 -10" />
        <path d="M31 20 q-4 -5 0 -10 q4 -5 0 -10" />
        <path d="M40 22 q-4 -5 0 -10 q4 -5 0 -10" />
      </g>
      <path d="M46 32 h4 a7 7 0 0 1 0 14 h-4" fill="none" stroke="#e8505b" strokeWidth="4" />
      <rect x="14" y="26" width="34" height="32" rx="5" fill="#fff" stroke="#14211e" strokeWidth="2.5" />
      <circle cx="34" cy="37" r="3.5" fill="#e8505b" />
      <path d="M21 50 l6 -7 3 3 5 -5 8 9 z" fill="#1f3a33" />
    </svg>
  );
}
