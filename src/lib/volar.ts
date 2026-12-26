// Microinteracción: una miniatura del producto vuela hasta el botón del carrito.
// Devuelve una promesa que se cumple al aterrizar (o enseguida si se pidió reducir movimiento).

export function volarAlCarrito(origen: Element | null, imagen?: string): Promise<void> {
  const destino = document.querySelector("[data-carrito]");
  if (!origen || !destino || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return Promise.resolve();
  const a = origen.getBoundingClientRect();
  const b = destino.getBoundingClientRect();
  const lado = Math.min(a.width, a.height, 160);
  const ficha = document.createElement("div");
  Object.assign(ficha.style, {
    position: "fixed", left: `${a.left + a.width / 2 - lado / 2}px`, top: `${a.top + a.height / 2 - lado / 2}px`,
    width: `${lado}px`, height: `${lado}px`, zIndex: "60", pointerEvents: "none", borderRadius: "16px",
    background: imagen ? `#fff url(${imagen}) center/contain no-repeat` : "var(--color-sol, #e8505b)",
    boxShadow: "0 10px 30px rgb(28 35 33 / 0.25)",
  });
  document.body.appendChild(ficha);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const vuelo = ficha.animate(
    [
      { transform: "translate(0, 0) scale(1)", opacity: 1 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 80}px) scale(0.55)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.08)`, opacity: 0.6 },
    ],
    { duration: 750, easing: "cubic-bezier(0.5, 0, 0.3, 1)" },
  );
  return vuelo.finished.then(() => {
    ficha.remove();
    destino.animate([{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }], { duration: 350, easing: "ease-out" });
  }, () => ficha.remove());
}
