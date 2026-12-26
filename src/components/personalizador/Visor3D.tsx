"use client";

import { useEffect, useRef, useState } from "react";
import type { Mando, VistaCamara } from "./escena3d";

type Render = (estado: { girando: boolean; mando: Mando | null; caliente: boolean }) => React.ReactNode;

const VISTAS: { id: VistaCamara; nombre: string }[] = [
  { id: "frente", nombre: "Frente" },
  { id: "costado", nombre: "Costado" },
  { id: "asa", nombre: "Atrás" },
  { id: "arriba", nombre: "Desde arriba" },
];

/**
 * Botón "Ver en 3D" + visor a pantalla completa. Usa <dialog>, así Escape lo cierra
 * y el foco queda adentro. El modelo se monta solo mientras está abierto.
 */
export function Visor3D({ titulo, render, magica = false, conAsa = true }: { titulo: string; render: Render; magica?: boolean; conAsa?: boolean }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [girando, setGirando] = useState(true);
  const [mando, setMando] = useState<Mando | null>(null);
  const [caliente, setCaliente] = useState(false);

  useEffect(() => {
    const d = dialogo.current!;
    const cerrar = () => setAbierto(false);
    d.addEventListener("close", cerrar);
    return () => d.removeEventListener("close", cerrar);
  }, []);

  const abrir = () => {
    setGirando(true);
    setMando(null);
    setCaliente(false);
    setAbierto(true);
    dialogo.current!.showModal();
  };

  const ir = (vista: VistaCamara) => {
    setGirando(false);
    setMando((m) => ({ vista, n: (m?.n ?? 0) + 1 }));
  };

  return (
    <>
      <button type="button" onClick={abrir} className="boton inline-flex items-center gap-2 rounded-sm border border-tinta/20 bg-blanco px-4 py-2 text-sm font-medium hover:border-tinta">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3 20 7.5v9L12 21l-8-4.5v-9Z" />
          <path d="M4 7.5 12 12l8-4.5M12 12v9" />
        </svg>
        Ver y mover en 3D
      </button>

      <dialog
        ref={dialogo}
        aria-label={titulo}
        className="visor3d m-0 h-dvh max-h-none w-screen max-w-none bg-papel p-0 text-tinta backdrop:bg-tinta/40"
      >
        <div className="flex h-full flex-col">
          <header className="flex items-center justify-between gap-3 border-b border-linea px-4 py-3">
            <h2 className="font-display text-lg font-bold">{titulo}</h2>
            <button type="button" autoFocus onClick={() => dialogo.current!.close()} className="boton rounded-sm bg-tinta px-4 py-2 text-sm font-medium text-papel">
              Cerrar
            </button>
          </header>

          <div className="relative min-h-0 flex-1">{abierto && render({ girando, mando, caliente })}</div>

          <div className="grid gap-3 border-t border-linea px-4 py-3">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Vistas">
              <button
                type="button"
                onClick={() => setGirando((g) => !g)}
                aria-pressed={girando}
                className="boton rounded-sm bg-tinta px-4 py-2 text-sm font-medium text-papel"
              >
                {girando ? "Pausar giro" : "Girar sola"}
              </button>
              {VISTAS.map((v) => ({ ...v, nombre: v.id === "asa" && !conAsa ? "Atrás" : v.nombre })).map((v) => (
                <button key={v.id} type="button" onClick={() => ir(v.id)} className="boton rounded-sm border border-tinta/20 bg-blanco px-4 py-2 text-sm hover:border-tinta">
                  {v.nombre}
                </button>
              ))}
              {magica && (
                <button
                  type="button"
                  onClick={() => setCaliente((c) => !c)}
                  aria-pressed={caliente}
                  className="boton rounded-sm border border-sol bg-blanco px-4 py-2 text-sm hover:bg-sol/10"
                >
                  {caliente ? "Dejar enfriar" : "Servir algo caliente"}
                </button>
              )}
            </div>
            <p className="text-xs text-tinta-suave">Arrastrá para girarla. Para acercarla, pellizcá con dos dedos o usá la rueda del mouse.</p>
          </div>
        </div>
      </dialog>
    </>
  );
}
