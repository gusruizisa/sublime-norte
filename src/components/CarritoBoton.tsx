"use client";

import Link from "next/link";
import { useCarrito } from "@/lib/carrito";

export function CarritoBoton() {
  const items = useCarrito();
  const n = items.reduce((t, i) => t + i.cantidad, 0);
  return (
    <Link href="/carrito" data-carrito className="boton relative min-h-10 h-10 gap-1 px-3 hover:bg-papel/50" aria-label={n ? `Carrito, ${n} productos` : "Carrito vacío"}>
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M5 7h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9z" /><path d="M9 7a3 3 0 0 1 6 0" />
      </svg>
      {n > 0 && (
        <span key={n} className="pop absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-sol px-1 text-xs font-medium text-tinta">{n}</span>
      )}
    </Link>
  );
}
