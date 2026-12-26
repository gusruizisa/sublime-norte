"use client";

import { useState } from "react";

/** Botón chico para copiar un dato (alias, CBU) al portapapeles. Sin JS, el dato sigue seleccionable a mano. */
export function BotonCopiar({ texto, etiqueta }: { texto: string; etiqueta: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // Navegadores sin permiso de portapapeles: queda el texto para seleccionar a mano.
    }
  }

  return (
    <button
      type="button"
      onClick={copiar}
      aria-label={`Copiar ${etiqueta}`}
      className="boton boton-linea inline-flex min-h-11 min-w-24 items-center justify-center rounded-sm px-3 text-sm font-medium"
    >
      <span aria-live="polite">{copiado ? "Copiado" : "Copiar"}</span>
    </button>
  );
}
