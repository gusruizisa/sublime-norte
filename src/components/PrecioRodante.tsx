"use client";

import { pesos } from "@/lib/marca";

/**
 * Precio que "rueda": cuando cambia, solo los dígitos nuevos entran desde abajo.
 * Cada carácter tiene una clave por posición (contando desde la derecha) y valor,
 * así React vuelve a montar —y anima— únicamente los que cambiaron.
 */
export function PrecioRodante({ valor, className = "" }: { valor: number; className?: string }) {
  const texto = pesos(valor);
  const n = texto.length;
  return (
    <span className={`inline-flex overflow-hidden ${className}`} aria-live="polite" aria-atomic="true">
      <span className="sr-only">{texto}</span>
      <span aria-hidden="true" className="inline-flex">
        {[...texto].map((ch, i) => (
          <span key={`${n - i}-${ch}`} className="digito-rueda inline-block whitespace-pre">{ch}</span>
        ))}
      </span>
    </span>
  );
}
