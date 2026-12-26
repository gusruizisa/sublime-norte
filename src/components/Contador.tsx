"use client";

import { useEffect, useRef, useState } from "react";

/** Número que sube desde 0 cuando aparece en pantalla (easeOutCubic). */
export function Contador({ hasta, duracion = 1200 }: { hasta: number; duracion?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [valor, setValor] = useState(hasta);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cuadro = 0;
    const obs = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      obs.disconnect();
      const inicio = performance.now();
      const paso = (t: number) => {
        const k = Math.min(1, (t - inicio) / duracion);
        setValor(Math.round(hasta * (1 - Math.pow(1 - k, 3))));
        if (k < 1) cuadro = requestAnimationFrame(paso);
      };
      cuadro = requestAnimationFrame(paso);
    }, { threshold: 0.6 });
    obs.observe(el);
    return () => { obs.disconnect(); cancelAnimationFrame(cuadro); };
  }, [hasta, duracion]);
  return <span ref={ref} className="tabular-nums">{valor}</span>;
}
