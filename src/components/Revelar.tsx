"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Muestra cada `.al-ver` la primera vez que entra en pantalla. Uno solo para todo el sitio. */
export function Revelar() {
  const ruta = usePathname();
  useEffect(() => {
    document.documentElement.classList.add("js");
    const pendientes = document.querySelectorAll<HTMLElement>(".al-ver:not(.visto)");
    if (!("IntersectionObserver" in window)) {
      pendientes.forEach((el) => el.classList.add("visto"));
      return;
    }
    const obs = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("visto");
          obs.unobserve(e.target);
        }
      },
      { threshold: 0.2, rootMargin: "0px 0px -6% 0px" },
    );
    pendientes.forEach((el) => {
      // Solo se esconde lo que todavía no se ve: lo que ya está en pantalla no parpadea
      if (el.getBoundingClientRect().top > window.innerHeight) el.classList.add("esperando");
      obs.observe(el);
    });
    return () => obs.disconnect();
  }, [ruta]);
  return null;
}
